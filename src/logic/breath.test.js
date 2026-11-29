import test from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, patternById, breathAt, cycleLength, cyclesFor } from './breath.js';

test('every pattern breathes out at least as long as it breathes in', () => {
  for (const p of PATTERNS) {
    const sum = (k) => p.phases.filter((x) => x.kind === k).reduce((s, x) => s + x.seconds, 0);
    assert.ok(sum('out') >= sum('in'), p.id);
  }
});

test('breathAt walks phases and fills then empties the lungs', () => {
  const box = patternById('box');
  assert.equal(cycleLength(box), 16);
  assert.equal(breathAt(box, 0).phase.kind, 'in');
  assert.equal(breathAt(box, 0).level, 0);
  assert.equal(breathAt(box, 4.5).phase.kind, 'hold');
  assert.equal(breathAt(box, 4.5).level, 1);
  assert.equal(breathAt(box, 9).phase.kind, 'out');
  assert.equal(breathAt(box, 16.1).cycle, 1);
  const mid = breathAt(box, 2).level;
  assert.ok(mid > 0.4 && mid < 0.6);
});

test('the physiological sigh tops up before the long exhale', () => {
  const sigh = patternById('sigh');
  const first = breathAt(sigh, 2.3).level;
  const top = breathAt(sigh, 3.35).level;
  assert.ok(top > first);
  assert.equal(breathAt(sigh, 9.5).phase.kind, 'out');
});

test('cycles for a duration', () => {
  assert.equal(cyclesFor(patternById('coherent'), 1), 5);
  assert.equal(cyclesFor(patternById('478'), 0.1), 1);
});
