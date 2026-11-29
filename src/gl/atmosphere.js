/**
 * The physics of the sky, in plain JavaScript.
 *
 * This is the twin of the scattering code in sky.frag.glsl. The shader paints
 * every pixel; this copy answers the handful of questions the page itself
 * asks each frame — how bright is the sky (exposure), is it light or dark
 * behind the copy (ink tone), what colour is the horizon (sea haze, page
 * background, the no-WebGL fallback). Keeping both on the same model means
 * the type and the picture can never disagree about what time it is.
 *
 * Kilometres throughout. Colours are linear RGB triples. Everything is pure
 * and allocation-free once the caller supplies the output arrays.
 */

export const RG = 6360; // sea level
export const RT = 6460; // top of the atmosphere
export const HR = 8; // Rayleigh scale height
export const HM = 1.2; // aerosol scale height
export const BR = [5.802e-3, 13.558e-3, 33.1e-3]; // Rayleigh scattering, per km
// Ozone (Chappuis band). The band peaks in the orange, between the red and
// green primaries, so the usual three-wavelength figures tint long twilight
// paths magenta; these are weighted toward what the eye integrates.
export const BO = [1.25e-3, 1.4e-3, 0.085e-3];
const RO = RG + 25; // heart of the ozone layer
export const CAM_R = RG + 0.02;

/** Sunlight above the atmosphere. The absolute scale is arbitrary; exposure undoes it. */
export const SUN_E = [20, 19.4, 18.6];
/** A full moon, lifted far above its true 1/400 000 so a night reads as a long exposure. */
export const MOON_E = [0.0069, 0.0072, 0.008];

const STEPS = 8;
// Twice-scattered light is bluer than the first bounce: it has met the
// Rayleigh spectrum twice.
const MULTI = [0.012, 0.022, 0.045];
// Light that has scattered more than once reaches air the sun itself no longer
// touches. It is modelled as the direct light a little higher up.
const MULTI_LIFT = 16;
// Haze keeps bouncing light around: its second bounce counts for more.
const MIE_MULTI = 2.5;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Aerosols for a haze amount of 0 (a washed, clear day) to 1 (heavy smog).
 * Returns per-km extinction (rgb, browner as it thickens) and scattering.
 */
export function aerosol(haze = 0, out = { ext: [0, 0, 0], sca: 0 }) {
  const h = clamp01(haze);
  const turbidity = 2.5 * Math.exp(h * 4);
  const base = 4.44e-3 * turbidity;
  out.ext[0] = base;
  out.ext[1] = base * (1 + 0.1 * h);
  out.ext[2] = base * (1 + 0.34 * h);
  out.sca = base * (0.9 - 0.1 * h);
  return out;
}

const chapman = (x, mu) => {
  const c = Math.sqrt(1.5707963 * x);
  return c / ((c - 1) * mu + 1);
};

/** Density-weighted path length (km) from radius r out to space. */
function slant(r, mu, H) {
  const x = r / H;
  const rho = Math.exp(-(r - RG) / H);
  if (mu >= 0) return H * rho * chapman(x, mu);
  const s = Math.sqrt(Math.max(1 - mu * mu, 0));
  const rho0 = Math.exp(Math.min((RG - r * s) / H, 12));
  return H * (2 * rho0 * chapman(x * s, 0) - rho * chapman(x, -mu));
}

/**
 * Fraction of a light above the atmosphere that reaches radius r. Pass no
 * aerosols (`mie` null) for points well above the haze layer.
 */
export function lightAt(r, mu, mie, out) {
  const rp = r * Math.sqrt(Math.max(1 - mu * mu, 0));
  const q = rp / RO;
  const above = smooth(17.5, 32.5, r - RG);
  const crossings = mu >= 0 ? 1 - above : 1 + above;
  const ozone =
    (15 / Math.sqrt(Math.max(1 - q * q, 0.0012))) * crossings * (1 - smooth(RO, RO + 12, rp));
  const tR = slant(r, mu, HR);
  const tM = mie ? slant(r, mu, HM) : 0;
  out[0] = Math.exp(-(BR[0] * tR + (mie ? mie.ext[0] : 0) * tM + BO[0] * ozone));
  out[1] = Math.exp(-(BR[1] * tR + (mie ? mie.ext[1] : 0) * tM + BO[1] * ozone));
  out[2] = Math.exp(-(BR[2] * tR + (mie ? mie.ext[2] : 0) * tM + BO[2] * ozone));
  return out;
}

const phaseMie = (c) => {
  const g = 0.8;
  const g2 = g * g;
  return (0.1193662 * (1 - g2) * (1 + c * c)) / ((2 + g2) * Math.pow(1 + g2 - 2 * g * c, 1.5));
};

const l = [0, 0, 0];
const lm = [0, 0, 0];
const od = [0, 0, 0];

/**
 * Radiance of the clear sky along a direction leaving the camera upward.
 * @param {number[]} dir     unit vector, y up (y is clamped to just above the horizon)
 * @param {{dir:number[], e:number[]}[]} lights  sun and/or moon
 * @param {{ext:number[], sca:number}} mie
 * @param {number[]} out
 */
export function skyRadiance(dir, lights, mie, out) {
  const mu0 = Math.max(dir[1], 0.0005);
  const tMax = -CAM_R * mu0 + Math.sqrt(CAM_R * CAM_R * (mu0 * mu0 - 1) + RT * RT);
  od[0] = od[1] = od[2] = 0;
  out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < STEPS; i++) {
    const s = (i + 0.5) / STEPS;
    const t = tMax * s * s;
    const dt = (tMax * 2 * s) / STEPS;
    const r = Math.sqrt(CAM_R * CAM_R + t * t + 2 * CAM_R * t * mu0);
    const h = r - RG;
    const dR = Math.exp(-h / HR);
    const dM = Math.exp(-h / HM);
    const dO = Math.max(0, 1 - Math.abs(h - 25) / 15);
    for (const light of lights) {
      if (light.e[1] <= 0) continue;
      const d = light.dir;
      const cos = dir[0] * d[0] + mu0 * d[1] + dir[2] * d[2];
      const pr = 0.0596831 * (1 + cos * cos);
      const pm = phaseMie(cos);
      const mu = (CAM_R * d[1] + t * cos) / r;
      lightAt(r, mu, mie, l);
      const lift = light.lift ?? MULTI_LIFT;
      lightAt(r + lift, mu, lift ? null : mie, lm);
      for (let k = 0; k < 3; k++) {
        const ext = BR[k] * dR + mie.ext[k] * dM + BO[k] * dO;
        const multi = lm[k] * MULTI[k];
        const src =
          light.e[k] *
          (BR[k] * dR * (l[k] * pr + multi) + mie.sca * dM * (l[k] * pm + multi * MIE_MULTI));
        out[k] += Math.exp(-(od[k] + ext * dt * 0.5)) * src * dt;
      }
    }
    for (let k = 0; k < 3; k++) od[k] += (BR[k] * dR + mie.ext[k] * dM + BO[k] * dO) * dt;
  }
  return out;
}

/**
 * Airlight close to the camera: the radiance a long level path through the
 * surface air builds up to. The sea fades toward this with distance; it is
 * not the same as the sky at the horizon, which at dusk is lit from far away
 * while the air nearby already stands in the Earth's shadow.
 */
export function airlight(dir, lights, mie, out) {
  out[0] = out[1] = out[2] = 0;
  for (const light of lights) {
    if (light.e[1] <= 0) continue;
    const d = light.dir;
    const cos = dir[0] * d[0] + dir[1] * d[1] + dir[2] * d[2];
    const pr = 0.0596831 * (1 + cos * cos);
    const pm = phaseMie(cos);
    lightAt(CAM_R, d[1], mie, l);
    const lift = light.lift ?? MULTI_LIFT;
    lightAt(CAM_R + lift, d[1], lift ? null : mie, lm);
    for (let k = 0; k < 3; k++) {
      const multi = lm[k] * MULTI[k];
      out[k] +=
        (light.e[k] *
          (BR[k] * (l[k] * pr + multi) + mie.sca * (l[k] * pm + multi * MIE_MULTI))) /
        (BR[k] + mie.ext[k]);
    }
  }
  return out;
}

export const luminance = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** The film curve of the shader (ACES fit), for one channel. */
export const filmic = (x) => clamp01((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));

/** Scene radiance → an 8-bit sRGB triple, the way the shader's last lines do it. */
export function display(c, exposure, out = [0, 0, 0]) {
  for (let k = 0; k < 3; k++) {
    const v = filmic(c[k] * exposure);
    out[k] = Math.round(
      255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)
    );
  }
  return out;
}
