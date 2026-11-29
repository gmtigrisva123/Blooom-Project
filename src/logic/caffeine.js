/**
 * Caffeine in the body over a day: one-compartment pharmacokinetics with
 * first-order absorption (peak ~45 minutes after drinking) and first-order
 * elimination with an adjustable half-life (3–7 h covers most adults;
 * pregnancy and some medicines push it much longer, smoking shortens it).
 *
 * Amounts are in milligrams "on board", not blood concentrations: the
 * question people ask is "how much of that coffee is still in me at bedtime".
 */

const KA = Math.log(2) / 0.25; // absorption half-life 15 min

/** Fraction of a dose present `dt` hours after drinking it. */
export function fractionAt(dt, halfLife = 5) {
  if (dt <= 0) return 0;
  const ke = Math.log(2) / halfLife;
  return (KA / (KA - ke)) * (Math.exp(-ke * dt) - Math.exp(-KA * dt));
}

/**
 * @param {number} t  hour on the same axis as the doses (may exceed 24)
 * @param {{ t: number, mg: number }[]} doses
 */
export function caffeineAt(t, doses, halfLife = 5) {
  let sum = 0;
  for (const d of doses) sum += d.mg * fractionAt(t - d.t, halfLife);
  return sum;
}

/** Sampled curve for drawing, from `from` to `to` hours. */
export function caffeineCurve(doses, halfLife, from, to, step = 0.1) {
  const out = [];
  for (let t = from; t <= to + 1e-9; t += step)
    out.push({ t, mg: caffeineAt(t, doses, halfLife) });
  return out;
}

/**
 * The latest hour a new dose of `mg` can be drunk and still leave no more
 * than `threshold` mg at `bedtime`. Null when even skipping it is too much.
 */
export function lastCallFor({ doses, halfLife = 5, bedtime, mg, threshold = 50 }) {
  const room = threshold - caffeineAt(bedtime, doses, halfLife);
  if (room <= 0) return null;
  // fractionAt rises then falls; search the falling side only.
  const peak =
    (Math.log(KA) - Math.log(Math.log(2) / halfLife)) / (KA - Math.log(2) / halfLife);
  if (mg * fractionAt(peak, halfLife) <= room) return bedtime - peak;
  let lo = peak;
  let hi = 72;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (mg * fractionAt(mid, halfLife) > room) lo = mid;
    else hi = mid;
  }
  return bedtime - hi;
}

/**
 * Rough caffeine per serving. Vietnamese phin coffee is usually robusta,
 * which carries about twice the caffeine of arabica, so a phin cup sits well
 * above a chain-store latte.
 */
export const DRINKS = [
  { id: 'phin', name: 'Cà phê phin', note: 'đen hoặc sữa đá', mg: 200 },
  { id: 'bacxiu', name: 'Bạc xỉu', note: 'nhiều sữa, ít cà phê', mg: 100 },
  { id: 'latte', name: 'Cà phê chuỗi', note: 'latte, cappuccino', mg: 130 },
  { id: 'espresso', name: 'Espresso', note: 'một shot', mg: 70 },
  { id: 'trasua', name: 'Trà sữa', note: 'ly vừa', mg: 80 },
  { id: 'tra', name: 'Trà xanh, trà đá', note: 'một ly', mg: 35 },
  { id: 'tangluc', name: 'Nước tăng lực', note: 'lon 250 ml', mg: 80 },
  { id: 'cola', name: 'Nước ngọt có ga', note: 'lon 330 ml', mg: 34 }
];

export const METABOLISM = [
  {
    id: 'fast',
    label: 'Nhanh',
    halfLife: 3,
    hint: 'Người hút thuốc, hoặc uống cà phê không thấy gì'
  },
  { id: 'normal', label: 'Trung bình', halfLife: 5, hint: 'Phần lớn người trưởng thành' },
  { id: 'slow', label: 'Chậm', halfLife: 7, hint: 'Nhạy caffeine, đang dùng thuốc tránh thai' }
];

export const SLEEP_THRESHOLD = 50;
