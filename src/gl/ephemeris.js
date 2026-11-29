/**
 * Where the sun and the moon are at any hour of the page's day.
 *
 * Elevations are true angles above the horizon (radians, negative below),
 * because the colour of the sky depends on nothing else: civil twilight ends
 * at −6°, the last light leaves at −18°. The horizontal position is given in
 * screen terms (0 left … 1 right) so a layout can keep a disc clear of its
 * copy; camera.js turns the pair into a real direction.
 */

export const SUNRISE = 6.0;
export const SUNSET = 18.2;
const MOONRISE = 18.4;
const MOONSET = 30.2;

const RAD = Math.PI / 180;
const SUN_NOON = 50 * RAD;
const SUN_MIDNIGHT = -42 * RAD;
const MOON_HIGH = 27 * RAD;
const MOON_LOW = -40 * RAD;

const wrap = (h) => ((h % 24) + 24) % 24;

/** A body that rises at `rise`, sets at `set` (hours, set may exceed 24). */
function arc(hour, rise, set, high, low) {
  const up = set - rise;
  let t = wrap(hour - rise);
  if (t <= up) {
    const f = t / up;
    return { elev: high * Math.sin(Math.PI * f), f };
  }
  t = (t - up) / (24 - up);
  return { elev: low * Math.sin(Math.PI * t), f: t < 0.5 ? 1 + t * 0.2 : -(1 - t) * 0.2 };
}

/** @returns {{ elev: number, x: number, day: number }} */
export function sunAt(hour) {
  const { elev, f } = arc(hour, SUNRISE, SUNSET, SUN_NOON, SUN_MIDNIGHT);
  return { elev, x: 0.12 + 0.76 * f, day: f };
}

/** @returns {{ elev: number, x: number }} */
export function moonAt(hour) {
  const { elev, f } = arc(hour, MOONRISE, MOONSET, MOON_HIGH, MOON_LOW);
  return { elev, x: 0.1 + 0.8 * f };
}

export const degrees = (rad) => rad / RAD;
