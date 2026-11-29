import { damp, dampHour } from '../engine/math.js';

/** sRGB hex → linear RGB, for the orb's two colours. */
const toLinear = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.pow(c / 255, 2.2));
};

/**
 * The sky's stage directions. The landing (by scroll position) and the rooms
 * (by what they show) write targets here; the renderer eases every value
 * toward its target at its own rate, so any change of scene becomes a
 * camera move instead of a cut.
 */
const DEFAULTS = {
  hour: 5.35,
  horizon: 0.3,
  orb: 0,
  orbX: 0.5,
  orbY: 0.5,
  orbR: 0.15,
  rings: 0,
  haze: 0,
  cloud: 1,
  // How much the camera pans with the pointer.
  pointer: 1,
  // 0 = sun and moon where the hour puts them; 1 = moved to the column bodyX.
  bodyShift: 0,
  bodyX: 0.86
};

const RATES = {
  hour: 3,
  horizon: 2.6,
  orb: 3,
  orbX: 4,
  orbY: 4,
  orbR: 5,
  rings: 2,
  haze: 1.4,
  cloud: 1.2,
  pointer: 2,
  bodyShift: 1.6,
  bodyX: 1.6
};

export const sky = {
  target: { ...DEFAULTS },
  cur: { ...DEFAULTS },
  rates: { ...RATES },
  orbA: toLinear('#0b4f5c'),
  orbB: toLinear('#7ef0d4'),
  orbATarget: toLinear('#0b4f5c'),
  orbBTarget: toLinear('#7ef0d4'),
  /** Set by anything that animates continuously (the breathing orb). */
  busy: false,

  set(partial) {
    Object.assign(this.target, partial);
  },

  /** Jump straight to the targets, e.g. on first paint. */
  snap(partial) {
    if (partial) Object.assign(this.target, partial);
    Object.assign(this.cur, this.target);
    this.orbA = this.orbATarget.slice();
    this.orbB = this.orbBTarget.slice();
  },

  setOrbColors(core, rim) {
    this.orbATarget = toLinear(core);
    this.orbBTarget = toLinear(rim);
  },

  resetRates() {
    Object.assign(this.rates, RATES);
  },

  /** Advance the eased values; returns how far from settled the stage is. */
  step(dt) {
    let motion = 0;
    for (const key in this.target) {
      const t = this.target[key];
      const c = this.cur[key];
      const next =
        key === 'hour'
          ? dampHour(c, t, this.rates.hour, dt)
          : damp(c, t, this.rates[key] ?? 3, dt);
      motion += Math.abs(next - c);
      this.cur[key] = next;
    }
    for (let i = 0; i < 3; i++) {
      this.orbA[i] = damp(this.orbA[i], this.orbATarget[i], 2.5, dt);
      this.orbB[i] = damp(this.orbB[i], this.orbBTarget[i], 2.5, dt);
    }
    return motion;
  }
};
