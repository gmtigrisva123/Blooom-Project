/**
 * Bedtimes and alarms that land between sleep cycles.
 *
 * A night is a run of roughly 90-minute cycles; waking at the end of one
 * feels far better than being pulled out of deep sleep halfway through.
 * Cycle length varies (about 70–120 minutes) between people and across the
 * night, which the interface says plainly — these are good guesses, not
 * physiology for one sleeper.
 */

export const CYCLE_MIN = 90;

const wrap = (h) => ((h % 24) + 24) % 24;

export const QUALITY = {
  6: { label: 'Rất đủ', tone: 'great' },
  5: { label: 'Lý tưởng', tone: 'great' },
  4: { label: 'Tạm ổn', tone: 'ok' },
  3: { label: 'Quá ít', tone: 'low' }
};

/** Going to bed at `bedtime` (hours), when should the alarm ring? */
export function wakeTimes(bedtime, latencyMin = 15, cycles = [6, 5, 4, 3]) {
  return cycles.map((n) => ({
    cycles: n,
    bed: wrap(bedtime),
    wake: wrap(bedtime + (latencyMin + n * CYCLE_MIN) / 60),
    sleepHours: (n * CYCLE_MIN) / 60,
    ...QUALITY[n]
  }));
}

/** Needing to be up at `wake` (hours), when to be in bed? */
export function bedTimes(wake, latencyMin = 15, cycles = [6, 5, 4, 3]) {
  return cycles.map((n) => ({
    cycles: n,
    bed: wrap(wake - (latencyMin + n * CYCLE_MIN) / 60),
    wake: wrap(wake),
    sleepHours: (n * CYCLE_MIN) / 60,
    ...QUALITY[n]
  }));
}

/**
 * A stylised hypnogram for drawing: depth 0 (awake) to 1 (deep sleep) over
 * `cycles` cycles. Early cycles dive deep; later ones stay shallow with
 * longer REM near the surface, as in real recordings.
 */
export function hypnogram(cycles, samplesPerCycle = 48) {
  const pts = [];
  for (let c = 0; c < cycles; c++) {
    const deep = Math.max(0.35, 1 - c * 0.17);
    const remTop = 0.12 + Math.min(0.08, c * 0.015);
    for (let i = 0; i < samplesPerCycle; i++) {
      const u = i / samplesPerCycle;
      // descend, linger, ascend into REM
      let d;
      if (u < 0.45) d = remTop + (deep - remTop) * Math.sin((u / 0.45) * (Math.PI / 2));
      else if (u < 0.6) d = deep;
      else d = deep + (remTop - deep) * Math.sin(((u - 0.6) / 0.4) * (Math.PI / 2));
      if (c === 0 && u < 0.08) d *= u / 0.08;
      pts.push({ x: (c + u) / cycles, d });
    }
  }
  pts.push({ x: 1, d: 0 });
  return pts;
}

export const LATENCY = [
  { id: 'quick', label: 'Ngủ ngay', minutes: 5 },
  { id: 'normal', label: 'Khoảng 15 phút', minutes: 15 },
  { id: 'slow', label: 'Khó ngủ', minutes: 30 }
];
