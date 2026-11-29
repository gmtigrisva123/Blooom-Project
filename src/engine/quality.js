import { addTick } from './ticker.js';

/**
 * Adaptive quality. Watches real frame times and trades sky resolution (and,
 * at the bottom rung, backdrop blur) for a steady frame rate. Devices that
 * keep up are nudged back up after a calm stretch.
 */
const LEVELS = [0.42, 0.55, 0.7, 0.85, 1];
const listeners = new Set();

const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
const small = typeof innerWidth === 'number' && innerWidth < 760;

export const quality = {
  level: small || dpr > 2 ? 1 : 2,
  max: LEVELS.length - 1,
  /** Sky render scale relative to CSS pixels. */
  get scale() {
    return LEVELS[this.level] * Math.min(dpr, 1.5);
  },
  get lite() {
    return this.level === 0;
  },
  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};

/** Pin quality to at most `level` (software rendering, battery saver...). */
export function capQuality(level) {
  quality.max = Math.max(0, Math.min(LEVELS.length - 1, level));
  if (quality.level > quality.max) set(quality.max);
}

/** Hold quality at one level and stop adapting (used when testing a look). */
export function pinQuality(level) {
  pinned = true;
  quality.max = LEVELS.length - 1;
  set(Math.max(0, Math.min(LEVELS.length - 1, level)));
}

let pinned = false;

function set(level) {
  if (level === quality.level) return;
  quality.level = level;
  document.documentElement.classList.toggle('is-lite', quality.lite);
  listeners.forEach((fn) => fn(quality));
}

export function initQuality() {
  let acc = 0;
  let frames = 0;
  let slow = 0;
  let calm = 0;
  let warmup = 1.2;

  addTick((dt) => {
    if (document.hidden || pinned) return;
    if (warmup > 0) {
      warmup -= dt;
      return;
    }
    acc += dt;
    frames++;
    if (acc < 1) return;
    const avg = acc / frames;
    acc = 0;
    frames = 0;
    if (avg > 1 / 42) {
      slow++;
      calm = 0;
      if (slow >= 2 && quality.level > 0) {
        set(quality.level - 1);
        slow = 0;
      }
    } else if (avg < 1 / 57) {
      calm++;
      slow = 0;
      if (calm >= 6 && quality.level < quality.max) {
        set(quality.level + 1);
        calm = 0;
      }
    } else {
      slow = Math.max(0, slow - 1);
    }
  }, 1000);
}
