/**
 * The colour of the sky at any hour, and where the sun and moon sit.
 *
 * Keyframes are written in sRGB hex (easy to art-direct) and converted once
 * to linear light, where blending looks like real light instead of muddy
 * paint. Everything here is pure so it can be unit tested in Node.
 */

const toLinear = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2));
};

// hour, zenith, mid sky, horizon, glow around the sun, star amount, cloud amount
const RAW = [
  [0.0, '#04060f', '#0a1028', '#17204a', '#3b4a8c', 1, 0.35],
  [3.5, '#04060f', '#0b122c', '#1b2452', '#3e4b8e', 1, 0.35],
  [5.0, '#070b1f', '#18204a', '#3a2f63', '#8a5a8c', 0.85, 0.45],
  [5.6, '#121c46', '#3d3a78', '#c0708e', '#ff9e7a', 0.45, 0.55],
  [6.1, '#24407e', '#8a72aa', '#ffab8a', '#ffd3a0', 0.08, 0.6],
  [6.8, '#3e6db0', '#a9a9c9', '#ffd2a8', '#fff0d2', 0, 0.55],
  [8.5, '#4b86c9', '#9fc8ea', '#f2e6d4', '#fff6e4', 0, 0.5],
  [12.0, '#3a86d6', '#86c0f0', '#eaf2f8', '#ffffff', 0, 0.42],
  [15.0, '#4683c7', '#9fc3e3', '#f3dcae', '#ffe6b0', 0, 0.5],
  [17.2, '#3c5d9e', '#c99a96', '#ffc07a', '#ffcf8a', 0, 0.6],
  [18.0, '#2c346f', '#b05a86', '#ff8a55', '#ffae6e', 0.05, 0.65],
  [18.7, '#1c2056', '#5a3a7c', '#d06a78', '#ff9a7a', 0.2, 0.6],
  [19.4, '#111640', '#2a2a62', '#4f3c78', '#a06a9a', 0.5, 0.5],
  [20.5, '#080c26', '#121a44', '#23305e', '#4b5a9c', 0.85, 0.4],
  [22.0, '#05081a', '#0c1232', '#1a2350', '#3f4d8e', 1, 0.35],
  [24.0, '#04060f', '#0a1028', '#17204a', '#3b4a8c', 1, 0.35]
];

const KEYS = RAW.map(([h, zenith, mid, horizon, glow, stars, cloud]) => ({
  h,
  zenith: toLinear(zenith),
  mid: toLinear(mid),
  horizon: toLinear(horizon),
  glow: toLinear(glow),
  stars,
  cloud
}));

const wrap = (h) => ((h % 24) + 24) % 24;
const mix3 = (out, a, b, t) => {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
  return out;
};

export function createSkyColors() {
  return {
    zenith: [0, 0, 0],
    mid: [0, 0, 0],
    horizon: [0, 0, 0],
    glow: [0, 0, 0],
    stars: 0,
    cloud: 0
  };
}

/** Fill `out` with the sky at `hour` (0..24, wraps). */
export function skyAt(hour, out = createSkyColors()) {
  const h = wrap(hour);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  let t = (h - a.h) / (b.h - a.h);
  t = t * t * (3 - 2 * t);
  mix3(out.zenith, a.zenith, b.zenith, t);
  mix3(out.mid, a.mid, b.mid, t);
  mix3(out.horizon, a.horizon, b.horizon, t);
  mix3(out.glow, a.glow, b.glow, t);
  out.stars = a.stars + (b.stars - a.stars) * t;
  out.cloud = a.cloud + (b.cloud - a.cloud) * t;
  return out;
}

const luminance = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** 'dark' when the sky behind the copy is bright enough for dark ink. */
export function toneAt(hour) {
  return luminance(skyAt(hour).mid) > 0.25 ? 'dark' : 'light';
}

export const SUNRISE = 6.0;
export const SUNSET = 18.2;
const MOONRISE = 18.4;
const MOONSET = 30.2;

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Sun and moon for an hour: x across the screen (0..1), elevation above the
 * horizon (0..1, negative below), apparent radius in screen heights and how
 * visible each one is.
 */
export function celestial(hour) {
  const h = wrap(hour);
  const st = (h - SUNRISE) / (SUNSET - SUNRISE);
  const sunElev = Math.sin(Math.PI * Math.min(1.08, Math.max(-0.08, st))) * 0.86;
  const sunLow = 1 - smooth(0, 0.45, sunElev);

  const mh = h < 12 ? h + 24 : h;
  const mt = (mh - MOONRISE) / (MOONSET - MOONRISE);
  const moonElev = Math.sin(Math.PI * Math.min(1.08, Math.max(-0.08, mt))) * 0.78;

  return {
    sunX: 0.12 + 0.76 * st,
    sunElev,
    sunR: 0.046 + 0.026 * sunLow,
    sunVis: smooth(-0.07, 0.03, sunElev),
    sunWarm: sunLow,
    moonX: 0.1 + 0.8 * mt,
    moonElev,
    moonR: 0.034,
    moonVis: smooth(-0.05, 0.06, moonElev) * (1 - smooth(-0.1, 0.25, sunElev) * 0.85)
  };
}

const SUN_LOW = toLinear('#ff7a45');
const SUN_HIGH = toLinear('#fff3dc');

export function sunColor(warm, out = [0, 0, 0]) {
  return mix3(out, SUN_HIGH, SUN_LOW, warm);
}

/**
 * Moon phase as a fraction of the synodic month: 0 new, 0.25 first quarter,
 * 0.5 full, 0.75 last quarter. Accurate to well under a day, which is all a
 * drawing of the moon needs.
 */
export function moonPhase(date = new Date()) {
  const SYNODIC = 29.530588853;
  const NEW_MOON_2000 = Date.UTC(2000, 0, 6, 18, 14);
  const days = (date.getTime() - NEW_MOON_2000) / 86400000;
  return (((days / SYNODIC) % 1) + 1) % 1;
}

export { toLinear };
