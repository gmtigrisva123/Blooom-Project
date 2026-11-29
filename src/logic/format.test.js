import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseVnd,
  formatVnd,
  formatVndShort,
  formatHours,
  formatClock,
  parseClock
} from './format.js';

test('parseVnd reads the ways people type money', () => {
  assert.equal(parseVnd('45k'), 45000);
  assert.equal(parseVnd('45 nghìn'), 45000);
  assert.equal(parseVnd('1.2tr'), 1200000);
  assert.equal(parseVnd('1,2 triệu'), 1200000);
  assert.equal(parseVnd('2 tỷ'), 2000000000);
  assert.equal(parseVnd('1.200.000'), 1200000);
  assert.equal(parseVnd('1.200.000 ₫'), 1200000);
  assert.equal(parseVnd('30000000'), 30000000);
  assert.equal(parseVnd('12,5'), 13);
  assert.equal(parseVnd(500), 500);
  assert.ok(Number.isNaN(parseVnd('')));
  assert.ok(Number.isNaN(parseVnd('abc')));
  assert.ok(Number.isNaN(parseVnd('1.2.3tr')));
});

test('formatVnd uses Vietnamese grouping', () => {
  assert.equal(formatVnd(1200000).replace(/\s/g, ' '), '1.200.000 ₫');
  assert.equal(formatVndShort(1200000), '1,2 triệu');
  assert.equal(formatVndShort(45000), '45 nghìn');
  assert.equal(formatVndShort(3.5e9), '3,5 tỷ');
});

test('formatHours stays human', () => {
  assert.equal(formatHours(0.62), '37 phút');
  assert.equal(formatHours(2.25), '2 giờ 15 phút');
  assert.equal(formatHours(16), '16 giờ');
  assert.equal(formatHours(0.001), 'dưới 1 phút');
});

test('formatClock and parseClock round-trip and wrap', () => {
  assert.equal(formatClock(6.5), '06:30');
  assert.equal(formatClock(24.25), '00:15');
  assert.equal(formatClock(-0.5), '23:30');
  assert.equal(parseClock('07:45'), 7.75);
  assert.ok(Number.isNaN(parseClock('25:00')));
});
