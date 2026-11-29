/**
 * Guided breathing patterns as timelines. `breathAt` answers, for any moment
 * of a session, which phase is running, how far through it is and how full
 * the lungs should look (0 empty → 1 full), which drives the orb.
 */

const inOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export const PATTERNS = [
  {
    id: 'sigh',
    name: 'Thở dài sinh lý',
    short: 'Dịu nhanh nhất',
    about:
      'Hai lần hít vào bằng mũi (một hơi dài, thêm một hơi ngắn cho căng phổi), rồi thở ra thật chậm bằng miệng. Hơi thở ra dài là tín hiệu để cơ thể hạ nhịp tim.',
    phases: [
      { kind: 'in', seconds: 2.4, level: 0.8, label: 'Hít vào bằng mũi' },
      { kind: 'in', seconds: 1.0, level: 1, label: 'Hít thêm một hơi ngắn' },
      { kind: 'out', seconds: 6.2, level: 0, label: 'Thở ra thật chậm' },
      { kind: 'rest', seconds: 0.8, level: 0, label: 'Nghỉ' }
    ]
  },
  {
    id: 'box',
    name: 'Thở hộp 4-4-4-4',
    short: 'Tỉnh táo, tập trung',
    about:
      'Hít vào 4 giây, giữ 4 giây, thở ra 4 giây, giữ 4 giây. Nhịp đều như bốn cạnh của một chiếc hộp, hợp trước giờ thi hay cuộc họp khó.',
    phases: [
      { kind: 'in', seconds: 4, level: 1, label: 'Hít vào' },
      { kind: 'hold', seconds: 4, level: 1, label: 'Giữ hơi' },
      { kind: 'out', seconds: 4, level: 0, label: 'Thở ra' },
      { kind: 'hold', seconds: 4, level: 0, label: 'Giữ' }
    ]
  },
  {
    id: '478',
    name: 'Thở 4-7-8',
    short: 'Dễ vào giấc ngủ',
    about:
      'Hít vào 4 giây, giữ 7 giây, thở ra 8 giây. Nhịp chậm nhất trong bốn bài, nên làm khi đã nằm xuống. Nếu thấy choáng, quay về thở bình thường.',
    phases: [
      { kind: 'in', seconds: 4, level: 1, label: 'Hít vào bằng mũi' },
      { kind: 'hold', seconds: 7, level: 1, label: 'Giữ hơi' },
      { kind: 'out', seconds: 8, level: 0, label: 'Thở ra bằng miệng' }
    ]
  },
  {
    id: 'coherent',
    name: 'Thở cộng hưởng',
    short: 'Cân bằng, đều đặn',
    about:
      'Hít vào 5,5 giây, thở ra 5,5 giây, khoảng 5,5 nhịp mỗi phút. Nhịp này giúp nhịp tim và hơi thở đồng bộ với nhau, hợp để làm đều đặn mỗi ngày.',
    phases: [
      { kind: 'in', seconds: 5.5, level: 1, label: 'Hít vào' },
      { kind: 'out', seconds: 5.5, level: 0, label: 'Thở ra' }
    ]
  }
];

export const patternById = (id) => PATTERNS.find((p) => p.id === id) ?? PATTERNS[0];

export const cycleLength = (pattern) => pattern.phases.reduce((s, p) => s + p.seconds, 0);

/** Whole cycles that fit in `minutes`, at least one. */
export const cyclesFor = (pattern, minutes) =>
  Math.max(1, Math.round((minutes * 60) / cycleLength(pattern)));

/**
 * @param {object} pattern
 * @param {number} t seconds since the session started
 */
export function breathAt(pattern, t) {
  const len = cycleLength(pattern);
  const cycle = Math.floor(Math.max(0, t) / len);
  let local = Math.max(0, t) - cycle * len;
  const phases = pattern.phases;
  let index = 0;
  while (index < phases.length - 1 && local >= phases[index].seconds) {
    local -= phases[index].seconds;
    index++;
  }
  const phase = phases[index];
  const progress = Math.min(1, local / phase.seconds);
  const prev = phases[(index + phases.length - 1) % phases.length];
  const from = index === 0 ? phases[phases.length - 1].level : prev.level;
  const level = from + (phase.level - from) * inOutSine(progress);
  return {
    index,
    phase,
    progress,
    remaining: phase.seconds - local,
    cycle,
    level
  };
}

export const FEELINGS = [
  { value: 1, label: 'Rất căng' },
  { value: 2, label: 'Hơi căng' },
  { value: 3, label: 'Bình thường' },
  { value: 4, label: 'Nhẹ nhõm' },
  { value: 5, label: 'Rất bình yên' }
];
