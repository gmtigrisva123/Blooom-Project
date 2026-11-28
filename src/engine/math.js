/**
 * Small numeric toolkit shared by the scroll engine, the sky and the
 * instruments. Everything here is pure and allocation-free.
 */

export const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);

export const lerp = (a, b, t) => a + (b - a) * t;

/** Where `v` sits between `a` and `b`, clamped to 0..1. */
export const progress = (v, a, b) => (a === b ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));

/** Re-map `v` from [a, b] to [c, d] without clamping. */
export const mapRange = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);

/**
 * Frame-rate independent smoothing toward a target. `lambda` is the decay
 * rate per second: 4 feels floaty, 12 feels tight.
 */
export const damp = (current, target, lambda, dt) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** Shortest signed distance between two hours on a 24 h clock. */
export const hourDelta = (from, to) => ((((to - from) % 24) + 36) % 24) - 12;

export const wrapHour = (h) => ((h % 24) + 24) % 24;

/** Damp an hour value along the shortest arc around the clock. */
export const dampHour = (current, target, lambda, dt) =>
  wrapHour(current + hourDelta(current, target) * (1 - Math.exp(-lambda * dt)));

export const smoothstep = (a, b, v) => {
  const t = progress(v, a, b);
  return t * t * (3 - 2 * t);
};

// Easing curves, all mapping 0..1 → 0..1.
export const ease = {
  linear: (t) => t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: (t) => Math.sin((t * Math.PI) / 2),
  inSine: (t) => 1 - Math.cos((t * Math.PI) / 2),
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutExpo: (t) =>
    t === 0
      ? 0
      : t === 1
        ? 1
        : t < 0.5
          ? Math.pow(2, 20 * t - 10) / 2
          : (2 - Math.pow(2, -20 * t + 10)) / 2,
  outBack: (t) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
};

/**
 * A segment of a timeline: eased local progress of `p` inside [a, b].
 * The workhorse of every scroll choreography in the landing.
 */
export const seg = (p, a, b, fn = ease.outCubic) => fn(progress(p, a, b));

/** Rise in over [a, b], hold, fall out over [c, d]. */
export const window4 = (p, a, b, c, d, fn = ease.inOutSine) =>
  p < c ? fn(progress(p, a, b)) : 1 - fn(progress(p, c, d));

/** Deterministic pseudo-random in 0..1 from an integer seed. */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

/** Mulberry32 — a tiny seeded PRNG for reproducible layouts. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
