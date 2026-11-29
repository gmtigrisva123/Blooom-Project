import test from 'node:test';
import assert from 'node:assert/strict';
import { fractionAt, caffeineAt, lastCallFor } from './caffeine.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} not within ${tol} of ${b}`);

test('absorption peaks within the first hour and then halves on schedule', () => {
  let peakT = 0;
  let peak = 0;
  for (let t = 0; t < 3; t += 0.01) {
    const f = fractionAt(t, 5);
    if (f > peak) {
      peak = f;
      peakT = t;
    }
  }
  assert.ok(peakT > 0.5 && peakT < 1.3, `peak at ${peakT}`);
  // Long after absorption, five hours halves what is left.
  near(fractionAt(15, 5) / fractionAt(10, 5), 0.5, 0.01);
});

test('the landing claim: a 3 pm coffee leaves about a quarter at 1 am', () => {
  const left = caffeineAt(25, [{ t: 15, mg: 200 }], 5) / 200;
  near(left, 0.25, 0.03);
});

test('nothing before the drink, doses add up', () => {
  assert.equal(caffeineAt(9, [{ t: 10, mg: 100 }]), 0);
  const one = caffeineAt(14, [{ t: 10, mg: 100 }]);
  const two = caffeineAt(14, [
    { t: 10, mg: 100 },
    { t: 10, mg: 100 }
  ]);
  near(two, one * 2, 1e-9);
});

test('last call leaves exactly the threshold at bedtime', () => {
  const bedtime = 23;
  const t = lastCallFor({ doses: [], halfLife: 5, bedtime, mg: 200, threshold: 50 });
  near(caffeineAt(bedtime, [{ t, mg: 200 }], 5), 50, 0.5);
  assert.ok(t < 14 && t > 11, `last call ${t}`);
  assert.equal(
    lastCallFor({ doses: [{ t: 21, mg: 300 }], bedtime, mg: 100, threshold: 50 }),
    null
  );
});
