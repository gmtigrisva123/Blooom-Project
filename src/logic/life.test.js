import test from 'node:test';
import assert from 'node:assert/strict';
import { remainingYears, timeTogether, expectedOccasions } from './life.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} not within ${tol} of ${b}`);

test('model reproduces Vietnamese life expectancy at birth', () => {
  near(remainingYears(0), 74.5, 0.3);
  near(remainingYears(0, 'male'), 72, 0.3);
  near(remainingYears(0, 'female'), 77, 0.3);
});

test('remaining years stay positive and shrink with age', () => {
  const r60 = remainingYears(60);
  const r80 = remainingYears(80);
  const r95 = remainingYears(95);
  assert.ok(r60 > 17 && r60 < 23, `e60 = ${r60}`);
  assert.ok(r80 > 5 && r80 < 10, `e80 = ${r80}`);
  assert.ok(r95 > 0 && r95 < r80);
});

test('the landing claim holds: two 5-day visits a year with a 55-year-old parent is under a year of days', () => {
  const t = timeTogether({ age: 55, visitsPerYear: 2, daysPerVisit: 5 });
  assert.ok(t.days < 365, `days = ${t.days}`);
  assert.ok(t.days > 150, `days = ${t.days}`);
});

test('occasions are bounded by remaining years', () => {
  const n = expectedOccasions(70);
  assert.ok(n > 8 && n < remainingYears(70) + 1);
});
