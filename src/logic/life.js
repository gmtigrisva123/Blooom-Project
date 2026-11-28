/**
 * Expected time together, from a Gompertz–Makeham mortality curve fitted to
 * Vietnamese life expectancy at birth (about 74.5 years; 72 for men, 77 for
 * women). It gives sensible remaining expectancy at every age (≈19 years at
 * 60, ≈7 at 80) instead of the naive "74 minus age", which goes negative for
 * anyone past 74.
 *
 * Every figure is a population average. The interface says so, and frames
 * the numbers around what the user can change (how often they visit), never
 * around a prediction for one person.
 */

const A = 0.0004; // background hazard
const C = 0.092; // ageing rate
const B = { both: 4.915e-5, male: 6.2353e-5, female: 3.874e-5 };

const survival = (x, sex) => {
  const b = B[sex] ?? B.both;
  return Math.exp(-A * x - (b / C) * (Math.exp(C * x) - 1));
};

/** Remaining life expectancy in years at `age`. */
export function remainingYears(age, sex = 'both') {
  const a = Math.max(0, Math.min(115, Number(age) || 0));
  const s0 = survival(a, sex);
  const dt = 0.1;
  let sum = 0;
  for (let t = a; t < 120; t += dt) sum += survival(t + dt / 2, sex) * dt;
  return sum / s0;
}

/**
 * Expected number of future yearly occasions (Tết, birthdays) still shared,
 * counting each year weighted by the chance it is reached.
 */
export function expectedOccasions(age, sex = 'both', firstInYears = 0.5) {
  const a = Math.max(0, Math.min(115, Number(age) || 0));
  const s0 = survival(a, sex);
  let n = 0;
  for (let k = 0; k < 120 - a; k++) n += survival(a + firstInYears + k, sex) / s0;
  return n;
}

/**
 * @param {{ age: number, sex?: string, visitsPerYear: number, daysPerVisit: number }} p
 * @returns {{ years: number, days: number, visits: number, tet: number }}
 */
export function timeTogether({ age, sex = 'both', visitsPerYear, daysPerVisit }) {
  const years = remainingYears(age, sex);
  const perYear = Math.min(365, Math.max(0, visitsPerYear) * Math.max(0, daysPerVisit));
  return {
    years,
    days: perYear * years,
    visits: Math.max(0, visitsPerYear) * years,
    tet: expectedOccasions(age, sex)
  };
}

/** Extra hours of conversation from a short call every so often. */
export function callHours({ age, sex = 'both', minutes, perWeek }) {
  return ((remainingYears(age, sex) * 52 * perWeek * minutes) / 60) | 0;
}

export const FREQUENCIES = [
  { id: 'tet', label: 'Chỉ dịp Tết', visits: 1, days: 5 },
  { id: 'twice', label: 'Tết và hè', visits: 2, days: 5 },
  { id: 'monthly', label: 'Mỗi tháng', visits: 12, days: 2 },
  { id: 'weekly', label: 'Mỗi cuối tuần', visits: 52, days: 1 },
  { id: 'home', label: 'Ở cùng nhà', visits: 365, days: 1 }
];
