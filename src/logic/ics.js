/**
 * Minimal iCalendar (RFC 5545) writer for the reminders Blooom offers:
 * a weekly call home, a bedtime, a 24-hour "do I still want it?" check, a
 * worry-time slot. Times are written as floating local time so a calendar
 * shows 20:00 as 20:00 wherever the phone happens to be.
 */

const pad = (n) => String(n).padStart(2, '0');

export function icsDate(d) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function utcStamp(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export const escapeText = (s) =>
  String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

/** Fold lines longer than 75 octets, as the spec requires (UTF-8 aware). */
export function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/**
 * @param {{ title: string, description?: string, start: Date, minutes?: number,
 *           rrule?: string, alarm?: number, uid?: string, now?: Date }} e
 *   alarm: minutes before start; rrule e.g. "FREQ=WEEKLY;BYDAY=SU"
 */
export function createIcs(e) {
  const now = e.now ?? new Date();
  const end = new Date(e.start.getTime() + (e.minutes ?? 15) * 60000);
  const uid =
    e.uid ?? `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 10)}@blooom`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Blooom//Cho mot ngay de tho hon//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${icsDate(e.start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escapeText(e.title)}`
  ];
  if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
  if (e.rrule) lines.push(`RRULE:${e.rrule}`);
  if (e.alarm != null) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(e.title)}`,
      `TRIGGER:-PT${Math.max(0, Math.round(e.alarm))}M`,
      'END:VALARM'
    );
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export const WEEKDAYS = [
  { code: 'MO', label: 'Thứ Hai', js: 1 },
  { code: 'TU', label: 'Thứ Ba', js: 2 },
  { code: 'WE', label: 'Thứ Tư', js: 3 },
  { code: 'TH', label: 'Thứ Năm', js: 4 },
  { code: 'FR', label: 'Thứ Sáu', js: 5 },
  { code: 'SA', label: 'Thứ Bảy', js: 6 },
  { code: 'SU', label: 'Chủ nhật', js: 0 }
];

/** Next date (from `from`) falling on JS weekday `js` at `hour`. */
export function nextWeekday(js, hour, from = new Date()) {
  const d = new Date(from);
  d.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
  let add = (js - d.getDay() + 7) % 7;
  if (add === 0 && d <= from) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}

/** Next occurrence of a clock hour (today if still ahead, else tomorrow). */
export function nextAt(hour, from = new Date()) {
  const d = new Date(from);
  d.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
  if (d <= from) d.setDate(d.getDate() + 1);
  return d;
}
