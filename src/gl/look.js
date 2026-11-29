import { camera, ray, directionAt, project } from './camera.js';
import { sunAt, moonAt, degrees } from './ephemeris.js';
import {
  SUN_E,
  MOON_E,
  CAM_R,
  aerosol,
  lightAt,
  skyRadiance,
  airlight,
  luminance,
  filmic,
  display
} from './atmosphere.js';

/**
 * Everything one frame of sky needs that is not per-pixel: where the camera
 * points, where the sun and moon are, how strong they still are at the
 * ground, and — the part that makes it read as a photograph — the exposure a
 * camera would pick for that light.
 */

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * How bright the meter lets the sky sit. A photographer exposes a sunset for
 * its highlights and a night for its mood, so the key falls with the sun.
 */
const KEYS = [
  [-18, 0.045],
  [-12, 0.06],
  [-6, 0.11],
  [0, 0.17],
  [5, 0.25],
  [15, 0.3]
];
function meterKey(sunDeg) {
  if (sunDeg <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) {
    if (sunDeg <= KEYS[i][0]) {
      const [a, ka] = KEYS[i - 1];
      const [b, kb] = KEYS[i];
      return lerp(ka, kb, (sunDeg - a) / (b - a));
    }
  }
  return KEYS[KEYS.length - 1][1];
}

/** Where the meter looks: five spots across the frame, weighted to the middle. */
const METER = [
  [0.5, 0.56],
  [0.22, 0.66],
  [0.78, 0.66],
  [0.3, 0.34],
  [0.7, 0.34]
];

export function createLook() {
  return {
    cam: camera(1.6, 0.3),
    sunDir: [0, 1, 0],
    moonDir: [0, 1, 0],
    sunE: [0, 0, 0],
    moonE: [0, 0, 0],
    sunGround: [0, 0, 0],
    moonGround: [0, 0, 0],
    ambient: [0, 0, 0],
    hazeL: [0, 0, 0],
    hazeC: [0, 0, 0],
    hazeR: [0, 0, 0],
    mie: { ext: [0, 0, 0], sca: 0 },
    exposure: 1,
    night: 0,
    sunDeg: 0,
    /** Sun in the frame: u, v in 0..1 (v up) and 0..1 for how much of it is in view. */
    sunScreen: { u: 0.5, v: 0.5, seen: 0, front: true },
    /** Moon in the frame, for the light it throws on the interface. */
    moonScreen: { u: 0.5, v: 0.5, front: true },
    /** How bright the finished picture is (0..1) left, right and top of frame. */
    backdropL: 0,
    backdropR: 0,
    backdropTop: 0,
    lights: [
      { dir: null, e: null },
      // Moonlight is too faint for its second bounce to need the lift.
      { dir: null, e: null, lift: 0 }
    ]
  };
}

const tmp = [0, 0, 0];
const dir = [0, 0, 0];
const proj = { u: 0, v: 0, front: false };

/**
 * @param {object} look  from createLook(), filled in place
 * @param {object} p
 * @param {number} p.hour
 * @param {number} p.horizon    screen height of the horizon, 0 bottom … 1 top
 * @param {number} p.aspect
 * @param {number} [p.haze]     0 clear … 1 smog
 * @param {number} [p.shift]    0 = bodies where the hour puts them, 1 = at bodyX
 * @param {number} [p.bodyX]    screen column for the sun and moon when shifted
 * @param {number} [p.yaw]
 * @param {number} [p.tilt]
 * @param {number} [p.cloud]    cloud cover, 0..1 (clouds are bright; the meter stops down)
 * @param {boolean} [p.portrait]  tall frame: the moon keeps to the top corner
 */
export function frameLook(look, p) {
  const { hour, horizon, aspect, haze = 0, shift = 0, bodyX = 0.86, yaw = 0, tilt = 0 } = p;
  const cam = camera(aspect, horizon, 0, 0, look.cam);
  const sun = sunAt(hour);
  const moon = moonAt(hour);
  const sunDeg = degrees(sun.elev);
  look.sunDeg = sunDeg;

  directionAt(cam, lerp(sun.x, bodyX, shift), sun.elev, look.sunDir);
  // On a tall phone the copy spans the full width, so the moon keeps to the
  // top-right corner instead of crossing behind the text.
  const moonX = p.portrait ? 0.82 : lerp(moon.x, bodyX, shift);
  directionAt(cam, moonX, moon.elev, look.moonDir);
  cam.yaw = yaw;
  cam.pitch += tilt;
  cam.sp = Math.sin(cam.pitch);
  cam.cp = Math.cos(cam.pitch);

  aerosol(haze, look.mie);

  // The sun stops mattering a little before astronomical dusk; moonlight
  // only shows once twilight is nearly gone. Fading both keeps the shader
  // from paying for a light that contributes nothing.
  const sunOn = smooth(-20, -14, sunDeg);
  const moonOn = smooth(-3.5, -8, sunDeg) * smooth(-9, -1, degrees(moon.elev));
  for (let k = 0; k < 3; k++) {
    look.sunE[k] = SUN_E[k] * sunOn;
    look.moonE[k] = MOON_E[k] * moonOn;
  }
  look.night = smooth(-4, -14, sunDeg);

  lightAt(CAM_R, look.sunDir[1], look.mie, tmp);
  for (let k = 0; k < 3; k++) look.sunGround[k] = look.sunE[k] * tmp[k];
  lightAt(CAM_R, look.moonDir[1], look.mie, tmp);
  for (let k = 0; k < 3; k++) look.moonGround[k] = look.moonE[k] * tmp[k];

  const lights = look.lights;
  lights[0].dir = look.sunDir;
  lights[0].e = look.sunE;
  lights[1].dir = look.moonDir;
  lights[1].e = look.moonE;

  // Sea haze: airlight along the water toward the left, middle and right of the frame.
  const hz = [look.hazeL, look.hazeC, look.hazeR];
  for (let i = 0; i < 3; i++) {
    ray(cam, i * 0.5, 0.5, dir);
    const n = 1 / Math.hypot(dir[0], dir[2]);
    dir[0] *= n;
    dir[2] *= n;
    dir[1] = 0;
    airlight(dir, lights, look.mie, hz[i]);
  }

  // Skylight on clouds and water: a coarse average of the dome.
  look.ambient[0] = look.ambient[1] = look.ambient[2] = 0;
  const DOME = [
    [0, 1, 0],
    [0.5, 0.5, 0.707],
    [-0.5, 0.5, 0.707],
    [0, 0.5, -0.866]
  ];
  for (const d of DOME) {
    skyRadiance(d, lights, look.mie, tmp);
    for (let k = 0; k < 3; k++) look.ambient[k] += tmp[k] * 0.25;
  }

  // Meter the frame.
  let logSum = 0;
  let left = 0;
  let right = 0;
  for (let i = 0; i < METER.length; i++) {
    ray(cam, METER[i][0], METER[i][1], dir);
    if (dir[1] < 0) dir[1] = -dir[1];
    skyRadiance(dir, lights, look.mie, tmp);
    const lum = luminance(tmp);
    if (i === 1) left = lum;
    if (i === 2) right = lum;
    logSum += Math.log(lum + 1e-7) * (i === 0 ? 2 : 1);
  }
  const mean = Math.max(Math.exp(logSum / (METER.length + 1)), 1e-9);
  look.exposure = (meterKey(sunDeg) * (1 - 0.22 * (p.cloud ?? 0))) / mean;
  look.backdropL = filmic(left * look.exposure);
  look.backdropR = filmic(right * look.exposure);
  ray(cam, 0.5, 0.92, dir);
  if (dir[1] < 0) dir[1] = -dir[1];
  skyRadiance(dir, lights, look.mie, tmp);
  look.backdropTop = filmic(luminance(tmp) * look.exposure);

  project(cam, look.sunDir, proj);
  const inFrame = Math.min(proj.u, 1 - proj.u, proj.v, 1 - proj.v);
  look.sunScreen.u = proj.u;
  look.sunScreen.v = proj.v;
  look.sunScreen.front = proj.front;
  look.sunScreen.seen = proj.front ? smooth(-0.3, 0.04, inFrame) * smooth(-2, 1, sunDeg) : 0;
  project(cam, look.moonDir, proj);
  look.moonScreen.u = proj.u;
  look.moonScreen.v = proj.v;
  look.moonScreen.front = proj.front;
  return look;
}

// ---- Questions the interface asks about an hour, framed the usual way ----

const probe = createLook();
const toneCache = new Map();
const cssCache = new Map();

/**
 * Which ink reads on a backdrop of the given brightness: 'dark' on a bright
 * sky, 'light' on a dim one. Passing the ink in use adds hysteresis, so type
 * never flickers between the two while the light hovers near the boundary.
 */
export function inkFor(backdrop, current) {
  if (current === 'dark') return backdrop < 0.15 ? 'light' : 'dark';
  if (current === 'light') return backdrop > 0.24 ? 'dark' : 'light';
  return backdrop > 0.2 ? 'dark' : 'light';
}

/** The ink for an hour under a clear sky, framed the usual way. */
export function toneAt(hour) {
  const key = Math.round((((hour % 24) + 24) % 24) * 30);
  let tone = toneCache.get(key);
  if (!tone) {
    frameLook(probe, { hour: key / 30, horizon: -0.2, aspect: 1.6 });
    tone = inkFor((probe.backdropL + probe.backdropR) / 2);
    toneCache.set(key, tone);
  }
  return tone;
}

/**
 * The sky at an hour as three CSS colours (top, middle, low): the page
 * background behind the canvas, and the whole sky where WebGL2 is missing.
 */
export function skyCss(hour, haze = 0) {
  const key = Math.round((((hour % 24) + 24) % 24) * 20) + Math.round(haze * 10) * 1000;
  let css = cssCache.get(key);
  if (!css) {
    frameLook(probe, { hour, horizon: 0.2, aspect: 1.6, haze });
    const c = [0, 0, 0];
    const at = (elev) => {
      dir[0] = 0.35 * Math.cos(elev);
      dir[1] = Math.sin(elev);
      dir[2] = Math.sqrt(Math.max(0, 1 - dir[0] * dir[0] - dir[1] * dir[1]));
      skyRadiance(dir, probe.lights, probe.mie, tmp);
      display(tmp, probe.exposure, c);
      return `rgb(${c[0]} ${c[1]} ${c[2]})`;
    };
    css = { top: at(1.0), mid: at(0.42), low: at(0.05) };
    if (cssCache.size > 600) cssCache.clear();
    cssCache.set(key, css);
  }
  return css;
}
