import test from 'node:test';
import assert from 'node:assert/strict';
import { hourlyRate, priceInHours, workSpan, subscriptionTotals, habitCost } from './money.js';

test('hourly rate counts commute hours as working hours', () => {
  const base = { income: 12000000, hoursPerWeek: 44, daysPerWeek: 5 };
  const noCommute = hourlyRate({ ...base, commuteMinutes: 0 });
  const commute = hourlyRate({ ...base, commuteMinutes: 60 });
  assert.ok(commute.rate < noCommute.rate);
  assert.equal(Math.round(noCommute.hoursPerMonth), 191);
  assert.equal(Math.round(commute.hoursPerMonth), 212);
});

test('work costs come off the top', () => {
  const r = hourlyRate({
    income: 10000000,
    workCosts: 1000000,
    hoursPerWeek: 40,
    daysPerWeek: 5,
    commuteMinutes: 0
  });
  assert.equal(Math.round(r.rate), Math.round(9000000 / ((40 * 52) / 12)));
});

test('price in hours and human spans', () => {
  assert.equal(priceInHours(100000, 50000), 2);
  assert.deepEqual(workSpan(0.5), { value: 30, unit: 'phút' });
  assert.deepEqual(workSpan(3), { value: 3, unit: 'giờ' });
  assert.equal(workSpan(24).unit, 'ngày làm việc');
  assert.equal(workSpan(100).unit, 'tuần làm việc');
  assert.equal(workSpan(400).unit, 'tháng làm việc');
});

test('subscriptions normalise yearly plans and track idle ones', () => {
  const t = subscriptionTotals([
    { price: 120000, cycle: 'year', used: true },
    { price: 50000, cycle: 'month', used: false }
  ]);
  assert.equal(t.monthly, 60000);
  assert.equal(t.idleYearly, 600000);
});

test('habit future value compounds monthly', () => {
  const h = habitCost({ price: 45000, timesPerWeek: 4, years: 10, annualRate: 0.05 });
  assert.equal(Math.round(h.perYear), 9360000);
  assert.ok(h.futureValue > h.paid);
  const flat = habitCost({ price: 10000, timesPerWeek: 3, years: 1, annualRate: 0 });
  assert.equal(Math.round(flat.futureValue), Math.round(flat.paid));
});
