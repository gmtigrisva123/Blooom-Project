/** Dates, times and counts, the way people say them in Vietnamese. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
const dayMonth = new Intl.DateTimeFormat('vi-VN', { day: 'numeric', month: 'numeric' });
const fullDate = new Intl.DateTimeFormat('vi-VN', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric'
});
const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' });

export const timeOf = (iso: string) => clock.format(new Date(iso));

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "vừa xong", "12 phút trước", "hôm qua", "3 ngày trước", "12/11". */
export function ago(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const diff = now.getTime() - then.getTime();
  if (diff < MINUTE) return 'vừa xong';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} phút trước`;
  const days = Math.round((startOfDay(now) - startOfDay(then)) / DAY);
  if (days === 0) return `${Math.floor(diff / HOUR)} giờ trước`;
  if (days === 1) return 'hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return then.getFullYear() === now.getFullYear()
    ? dayMonth.format(then)
    : fullDate.format(then);
}

/** "hôm nay lúc 10:42", "hôm qua lúc 21:05", "12/11 lúc 08:00". */
export function when(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(then)) / DAY);
  const day = days === 0 ? 'hôm nay' : days === 1 ? 'hôm qua' : dayMonth.format(then);
  return `${day} lúc ${clock.format(then)}`;
}

/** "Chủ nhật, 29 tháng 11". */
export function today(now = new Date()): string {
  const name = weekday.format(now);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}, ${now.getDate()} tháng ${now.getMonth() + 1}`;
}

export function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return 'Khuya rồi';
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/** The given name people answer to: the last word of a Vietnamese full name. */
export function givenName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] || name;
}

export function initial(name: string): string {
  return (givenName(name).charAt(0) || '·').toUpperCase();
}

/** Minutes until a moment, rounded up, for "thử lại sau khoảng N phút". */
export function minutesUntil(iso: string, now = Date.now()): number {
  return Math.max(1, Math.ceil((Date.parse(iso) - now) / MINUTE));
}

export const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform ?? '');

/** The platform's command key, as it is printed on the keyboard. */
export const MOD = isMac ? '⌘' : 'Ctrl';
