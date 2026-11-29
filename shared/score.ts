/**
 * "Độ sáng tỏ": how ready a note is to act on, 0–100.
 *
 * The overall number is always the plain average of the four criterion
 * scores, computed here rather than asked of the model. That keeps the total
 * honest (it can never disagree with the bars beneath it) and lets one
 * criterion be re-weighed on its own without re-running the rest.
 */

export interface ScoreBand {
  id: 'mo' | 'hung-sang' | 'sang-dan' | 'sang-to';
  /** Lowest score in the band. */
  from: number;
  label: string;
  /** What the band means for the person, in one line. */
  meaning: string;
}

export const SCORE_BANDS: readonly ScoreBand[] = [
  {
    id: 'mo',
    from: 0,
    label: 'Còn mờ',
    meaning: 'Mới là ý ban đầu. Thêm vài chi tiết nữa là bắt tay vào được.'
  },
  {
    id: 'hung-sang',
    from: 40,
    label: 'Hửng sáng',
    meaning: 'Đã có hướng đi. Còn vài chỗ cần nói rõ hơn.'
  },
  {
    id: 'sang-dan',
    from: 60,
    label: 'Sáng dần',
    meaning: 'Khá rõ rồi. Gỡ nốt mấy điểm nghẽn là làm được.'
  },
  {
    id: 'sang-to',
    from: 80,
    label: 'Sáng tỏ',
    meaning: 'Rõ ràng và làm được ngay.'
  }
];

export function clampScore(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function overallScore(scores: readonly number[]): number {
  if (!scores.length) return 0;
  const sum = scores.reduce((a, b) => a + b, 0);
  return Math.round(sum / scores.length);
}

export function bandOf(score: number): ScoreBand {
  let band = SCORE_BANDS[0]!;
  for (const b of SCORE_BANDS) if (score >= b.from) band = b;
  return band;
}
