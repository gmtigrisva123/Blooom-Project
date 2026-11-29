/**
 * The pinhole camera the sky is seen through.
 *
 * World axes: x right, y up, z into the screen. The camera never rolls; it
 * pitches so the horizon sits where the page asks for it and pans a degree
 * or two with the pointer. The shader builds its rays with the same four
 * numbers (see cameraRay in sky.frag.glsl).
 */

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * @param {number} aspect   width / height of the frame
 * @param {number} horizon  where the horizon sits, 0 bottom … 1 top (may leave the frame)
 * @param {number} [yaw]    pan, radians
 * @param {number} [tilt]   extra pitch, radians
 */
export function camera(aspect, horizon, yaw = 0, tilt = 0, out = {}) {
  // About a 28 mm lens in landscape; a little wider when the phone is upright
  // so there is still sky around the copy, and capped on ultrawide frames.
  const tanV =
    aspect >= 1 ? Math.min(0.47, 1.15 / aspect) : 0.47 + 0.15 * (1 - smooth(0.6, 1, aspect));
  const pitch = Math.atan((1 - 2 * horizon) * tanV) + tilt;
  out.aspect = aspect;
  out.tanV = tanV;
  out.pitch = pitch;
  out.sp = Math.sin(pitch);
  out.cp = Math.cos(pitch);
  out.yaw = yaw;
  return out;
}

/** World direction through a point of the frame (u, v in 0..1, v up). */
export function ray(cam, u, v, out = [0, 0, 0]) {
  const x = (2 * u - 1) * cam.aspect * cam.tanV;
  const y = (2 * v - 1) * cam.tanV;
  const n = 1 / Math.hypot(x, y, 1);
  const dy = (y * cam.cp + cam.sp) * n;
  const dz = (cam.cp - y * cam.sp) * n;
  const dx = x * n;
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  out[0] = dx * cy + dz * sy;
  out[1] = dy;
  out[2] = dz * cy - dx * sy;
  return out;
}

/**
 * The direction that has a given elevation and lands on a given screen
 * column when the camera is not panned. This is how the sun can keep a true
 * height in the sky and still sit where a layout wants it.
 */
export function directionAt(cam, x, elev, out = [0, 0, 0]) {
  const k = (2 * x - 1) * cam.tanV * cam.aspect;
  const ce = Math.cos(elev);
  const se = Math.sin(elev);
  // Solve  cos e · sin a = k (sin e · sin p + cos e · cos a · cos p)  for the azimuth a.
  const amp = Math.hypot(1, k * cam.cp);
  const phi = Math.atan(k * cam.cp);
  const rhs = (k * (se / Math.max(ce, 1e-6)) * cam.sp) / amp;
  const a = phi + Math.asin(Math.min(1, Math.max(-1, rhs)));
  out[0] = ce * Math.sin(a);
  out[1] = se;
  out[2] = ce * Math.cos(a);
  return out;
}

/** Where a world direction lands in the frame: u, v in 0..1 and whether it is in front. */
export function project(cam, d, out = { u: 0, v: 0, front: false }) {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const x = d[0] * cy - d[2] * sy;
  const z0 = d[2] * cy + d[0] * sy;
  const y = d[1] * cam.cp - z0 * cam.sp;
  const z = z0 * cam.cp + d[1] * cam.sp;
  out.front = z > 1e-4;
  const iz = 1 / Math.max(z, 1e-4);
  out.u = 0.5 + (0.5 * x * iz) / (cam.tanV * cam.aspect);
  out.v = 0.5 + (0.5 * y * iz) / cam.tanV;
  return out;
}
