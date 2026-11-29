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
  bodyShift: 1,
  bodyX: 0.5
};

/** How far the middle of the screen has travelled through a section, 0..1. */
export const centre = (s) => (scroll.y + scroll.vh * 0.5 - s.top) / s.height;

/**
 * Hand the sky to whichever section the middle of the screen is in.
 * @param {object} s  measured scene
 * @param {(c: number) => object} program  sky values (hour included) for centre progress c
 * @returns {number} the centre progress, so the caller can reuse it
 */
export function steerSky(s, program) {
  const c = centre(s);
  if (journey.owns && c >= 0 && c < 1) sky.set({ ...NEUTRAL, ...program(c) });
  return c;
}

/**
 * The hour of a chapter as it scrolls by. The day does not pass evenly: a
 * chapter hurries in from its neighbour's hour, then holds the sky near its
 * own (from `a` to `b`) for the long middle stretch in which it is read,
 * and hurries on. `start` and `end` are shared with the chapters either
 * side, so the day stays one unbroken take.
 */
export function dwell(c, [start, a, b, end]) {
  if (c < 0.22) return lerp(start, a, clamp(c / 0.22));
  if (c < 0.78) return lerp(a, b, (c - 0.22) / 0.56);
  return lerp(b, end, clamp((c - 0.78) / 0.22));
}
