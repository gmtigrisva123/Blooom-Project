/**
 * Money as life energy: the real hourly rate of a job (pay divided by all the
 * hours the job takes, commute included) and what purchases, subscriptions
 * and small habits cost when measured in those hours.
 */

export const WEEKS_PER_MONTH = 52 / 12;

/**
 * @param {{ income: number, hoursPerWeek: number, commuteMinutes: number,
 *           daysPerWeek: number, workCosts?: number }} p
 */
export function hourlyRate({
  income,
  hoursPerWeek,
  commuteMinutes,
  daysPerWeek,
  workCosts = 0
}) {
  const commuteHoursWeek = (Math.max(0, commuteMinutes) * Math.max(0, daysPerWeek)) / 60;
  const hoursPerMonth = (Math.max(0, hoursPerWeek) + commuteHoursWeek) * WEEKS_PER_MONTH;
  const net = Math.max(0, income - Math.max(0, workCosts));
  return {
    rate: hoursPerMonth > 0 ? net / hoursPerMonth : 0,
    hoursPerMonth,
    commuteHoursMonth: commuteHoursWeek * WEEKS_PER_MONTH
  };
}

export function priceInHours(price, rate) {
  return rate > 0 ? Math.max(0, price) / rate : 0;
}

/**
 * Turn work hours into the unit a person feels: minutes, hours, working
 * days (of `dayHours`), weeks or months of work.
 */
export function workSpan(hours, dayHours = 8) {
  if (hours < 1) return { value: Math.round(hours * 60), unit: 'phút' };
  if (hours < dayHours) return { value: Math.round(hours * 10) / 10, unit: 'giờ' };
  const days = hours / dayHours;
  if (days < 5.5) return { value: Math.round(days * 10) / 10, unit: 'ngày làm việc' };
  if (days < 22) return { value: Math.round((days / 5.5) * 10) / 10, unit: 'tuần làm việc' };
  return { value: Math.round((days / 22) * 10) / 10, unit: 'tháng làm việc' };
}

/** Monthly cost of a subscription whatever its billing cycle. */
export const monthlyOf = (item) => (item.cycle === 'year' ? item.price / 12 : item.price);

export function subscriptionTotals(items) {
  let monthly = 0;
  let idle = 0;
  for (const it of items) {
    const m = monthlyOf(it);
    monthly += m;
    if (!it.used) idle += m;
  }
  return { monthly, yearly: monthly * 12, idleMonthly: idle, idleYearly: idle * 12 };
}

/**
 * A small repeated purchase: yearly cost, and what the same money would
 * become if deposited monthly at `annualRate` instead.
 */
export function habitCost({ price, timesPerWeek, years = 10, annualRate = 0.05 }) {
  const monthly = Math.max(0, price) * Math.max(0, timesPerWeek) * WEEKS_PER_MONTH;
  const n = Math.round(years * 12);
  const r = annualRate / 12;
  const futureValue = r === 0 ? monthly * n : monthly * ((Math.pow(1 + r, n) - 1) / r);
  return { monthly, perYear: monthly * 12, paid: monthly * n, futureValue };
}

export const SUBSCRIPTION_PRESETS = [
  { name: 'Netflix', price: 260000, cycle: 'month' },
  { name: 'Spotify Premium', price: 59000, cycle: 'month' },
  { name: 'YouTube Premium', price: 79000, cycle: 'month' },
  { name: 'iCloud+ 200 GB', price: 59000, cycle: 'month' },
  { name: 'Google One 2 TB', price: 225000, cycle: 'month' },
  { name: 'ChatGPT Plus', price: 520000, cycle: 'month' },
  { name: 'Phòng gym', price: 500000, cycle: 'month' },
  { name: 'FPT Play', price: 80000, cycle: 'month' },
  { name: 'Tên miền + hosting', price: 1200000, cycle: 'year' }
];

export const PRICE_PRESETS = [
  { name: 'Ly trà sữa', price: 45000 },
  { name: 'Cà phê sữa đá', price: 29000 },
  { name: 'Chuyến xe công nghệ', price: 65000 },
  { name: 'Đôi giày mới', price: 1200000 },
  { name: 'Tai nghe không dây', price: 3500000 },
  { name: 'Điện thoại đời mới', price: 30000000 }
];
