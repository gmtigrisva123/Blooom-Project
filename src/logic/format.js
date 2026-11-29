/**
 * Vietnamese formatting and parsing for money, durations and clock times.
 * Pure functions, unit tested in format.test.js.
 */

const nf0 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

export const pad2 = (n) => String(n).padStart(2, '0');

export function formatNumber(n, digits = 0) {
  if (!Number.isFinite(n)) return '—';
  return digits === 0
    ? nf0.format(n)
    : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(n);
}

/** 1200000 → "1.200.000 ₫" */
export function formatVnd(n) {
  if (!Number.isFinite(n)) return '—';
  return `${nf0.format(Math.round(n))} ₫`;
}

/** 1200000 → "1,2 triệu", 45000 → "45 nghìn", 3.5e9 → "3,5 tỷ" */
export function formatVndShort(n) {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1e9) return `${nf1.format(n / 1e9)} tỷ`;
  if (a >= 1e6) return `${nf1.format(n / 1e6)} triệu`;
  if (a >= 1e3) return `${nf0.format(n / 1e3)} nghìn`;
  return `${nf0.format(n)} đồng`;
}

/**
 * Read money the way people type it: "45k", "45 nghìn", "1.2tr", "1,2 triệu",
 * "2 tỷ", "1.200.000", "30000000". Returns NaN when it cannot.
 */
export function parseVnd(input) {
  if (typeof input === 'number') return input;
  if (!input) return NaN;
  let s = String(input)
    .toLowerCase()
    .normalize('NFC')
    .replace(/[₫đ]|vnd|đồng|dong/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!s) return NaN;

  let mult = 1;
  const units = [
    [/(tỷ|ty|tỉ|ti|b)$/, 1e9],
    [/(triệu|trieu|tr|m)$/, 1e6],
    [/(nghìn|nghin|ngàn|ngan|k)$/, 1e3]
  ];
  for (const [re, m] of units) {
    if (re.test(s)) {
      s = s.replace(re, '');
      mult = m;
      break;
    }
  }
  if (!s) return NaN;

  if (mult === 1) {
    // No unit: dots and commas are thousands separators ("1.200.000").
    // A single separator followed by 1–2 digits is a decimal ("12,5").
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    else s = s.replace(',', '.');
  } else {
    // With a unit, a separator is a decimal point: "1,2tr", "1.5 triệu".
    s = s.replace(',', '.');
    if ((s.match(/\./g) || []).length > 1) return NaN;
  }
  if (!/^\d*\.?\d+$/.test(s)) return NaN;
  return Math.round(parseFloat(s) * mult);
}

/** 0.62 → "37 phút", 2.25 → "2 giờ 15 phút", 16 → "16 giờ" */
export function formatHours(h) {
  if (!Number.isFinite(h) || h < 0) return '—';
  const totalMin = Math.round(h * 60);
  if (totalMin < 1) return 'dưới 1 phút';
  if (totalMin < 60) return `${totalMin} phút`;
  const hh = Math.floor(totalMin / 60);
  const mm = totalMin % 60;
  if (hh >= 100) return `${nf0.format(Math.round(h))} giờ`;
  return mm === 0 || hh >= 24 ? `${hh} giờ` : `${hh} giờ ${mm} phút`;
}

/** 6.5 → "06:30"; wraps past midnight. */
export function formatClock(hour) {
  if (!Number.isFinite(hour)) return '--:--';
  let total = Math.round(hour * 60) % 1440;
  if (total < 0) total += 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

/** "06:30" → 6.5, or NaN */
export function parseClock(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(text).trim());
  if (!m) return NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return NaN;
  return h + min / 60;
}

/** Hours since local midnight for a Date. */
export const hourOf = (d = new Date()) =>
  d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
