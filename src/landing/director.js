import { scroll } from '../engine/scroll.js';
import { sky } from '../gl/stage.js';
import { lerp, clamp } from '../engine/math.js';

/**
 * The landing's hold on the sky. While a room is open the room owns the sky
 * and the journey goes quiet; closing the room hands it back.
 */
export const journey = { owns: true };

/** Everything the journey controls, so no section leaves a stray value behind. */
const NEUTRAL = {
  horizon: -0.42,
  orb: 0,
  rings: 0,
  haze: 0,
  cloud: 1,
  pointer: 1,
  bodyShift: 0
};

/**
 * Hand the sky to whichever section the middle of the screen is in.
 * @param {object} s  measured scene
 * @param {[number, number]} hours  sky hour at the section's top and bottom
 * @param {(c: number) => object} [program]  extra sky values for centre progress c
 */
export function steerSky(s, hours, program) {
  if (!journey.owns) return;
  const c = (scroll.y + scroll.vh * 0.5 - s.top) / s.height;
  if (c < 0 || c >= 1) return;
  sky.set({ ...NEUTRAL, hour: lerp(hours[0], hours[1], c), ...(program ? program(c) : null) });
}

/**
 * Where the pinned window of a section sits in pass progress: [lo, hi].
 * For a section taller than the screen this is while its sticky stage is
 * pinned; for a shorter one, while it is entirely on screen.
 */
export function pinWindow(s) {
  const total = s.height + scroll.vh;
  const a = scroll.vh / total;
  const b = s.height / total;
  return a < b ? [a, b] : [b, a];
}

/** Current top of a section's sticky stage, in viewport pixels. */
export function stageTop(s) {
  const t = s.top - scroll.y;
  if (t > 0) return t;
  const over = -t - Math.max(0, s.height - scroll.vh);
  return over > 0 ? -over : 0;
}

/** Local progress inside the pinned window. */
export const pinned = (p, s) => {
  const [lo, hi] = pinWindow(s);
  return clamp((p - lo) / (hi - lo));
};
