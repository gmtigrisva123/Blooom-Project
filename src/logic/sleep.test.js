import test from 'node:test';
import assert from 'node:assert/strict';
import { wakeTimes, bedTimes, hypnogram } from './sleep.js';

test('wake times are whole cycles after falling asleep', () => {
  const [six, five] = wakeTimes(23, 15);
  assert.equal(six.cycles, 6);
  assert.equal(six.wake, (23 + 0.25 + 9) % 24); // 07:15
  assert.equal(five.wake, (23 + 0.25 + 7.5) % 24); // 05:45
});

test('bedtimes count back from the alarm and wrap past midnight', () => {
  const [six, five, four] = bedTimes(6.5, 15);
  assert.equal(six.bed, 21.25); // 21:15
  assert.equal(five.bed, 22.75); // 22:45
  assert.equal(four.bed, 0.25); // 00:15
});

test('hypnogram is a closed night that starts and ends awake', () => {
  const pts = hypnogram(5);
  assert.equal(pts[0].d, 0);
  assert.equal(pts.at(-1).d, 0);
  assert.ok(pts.every((p) => p.d >= 0 && p.d <= 1));
  const firstDeep = Math.max(...pts.filter((p) => p.x < 0.2).map((p) => p.d));
  const lastDeep = Math.max(...pts.filter((p) => p.x > 0.8 && p.x < 1).map((p) => p.d));
  assert.ok(firstDeep > lastDeep);
});
