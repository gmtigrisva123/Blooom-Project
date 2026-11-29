import test from 'node:test';
import assert from 'node:assert/strict';
import { createIcs, fold, escapeText, nextWeekday, nextAt } from './ics.js';

test('a weekly reminder is a valid single-event calendar', () => {
  const ics = createIcs({
    title: 'Gọi cho Mẹ',
    description: 'Hỏi mẹ hôm nay thế nào, kể một chuyện vui.',
    start: new Date(2026, 10, 29, 20, 0),
    minutes: 20,
    rrule: 'FREQ=WEEKLY;BYDAY=SU',
    alarm: 10,
    uid: 'test@blooom',
    now: new Date(Date.UTC(2026, 10, 28, 12, 0, 0))
  });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261129T200000\r\n/);
  assert.match(ics, /DTEND:20261129T202000\r\n/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=SU\r\n/);
  assert.match(ics, /TRIGGER:-PT10M\r\n/);
  assert.match(ics, /DTSTAMP:20261128T120000Z/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  for (const line of ics.split('\r\n')) {
    assert.ok(new TextEncoder().encode(line).length <= 75, line);
  }
});

test('text is escaped and long lines fold without splitting characters', () => {
  assert.equal(escapeText('a, b; c\nd'), 'a\\, b\\; c\\nd');
  const long = 'DESCRIPTION:' + 'Thở ra thật chậm, '.repeat(10);
  const folded = fold(long);
  assert.ok(folded.includes('\r\n '));
  assert.equal(folded.replace(/\r\n /g, ''), long);
});

test('next weekday and next clock time move forward', () => {
  const from = new Date(2026, 10, 28, 21, 0); // a Saturday
  const sun = nextWeekday(0, 20, from);
  assert.equal(sun.getDay(), 0);
  assert.equal(sun.getDate(), 29);
  const sat = nextWeekday(6, 20, from); // 20:00 today has passed
  assert.equal(sat.getDate(), 5);
  assert.equal(nextAt(22.5, from).getDate(), 28);
  assert.equal(nextAt(7, from).getDate(), 29);
});
