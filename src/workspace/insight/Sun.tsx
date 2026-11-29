/**
 * The workspace's signature measure: a sun on a horizon.
 *
 * "Độ sáng tỏ" is drawn the way the landing draws a day. At 0 the sun is
 * still under the horizon and only its glow shows; at 100 it stands clear of
 * the line. While the AI is reading, the glow breathes; as criterion scores
 * arrive, the sun rises to meet them. The disc uses the exact gradient of the
 * last "o" in the Blooom wordmark — it is the same sun.
 */
import { useId } from 'preact/hooks';
import type { EvaluationPoint } from '@shared/types';

const W = 200;
const H = 122;
const HORIZON = 96;
const R = 30;

/** Reflections on the water: shorter and fainter the further from the line. */
const SHIMMER = [
  { dy: 7, half: 16, opacity: 0.6 },
  { dy: 14, half: 10, opacity: 0.38 },
  { dy: 21, half: 5, opacity: 0.2 }
];

export function Sun({
  score,
  thinking = false,
  size = 'md'
}: {
  /** 0–100, or null when there is nothing to show yet. */
  score: number | null;
  thinking?: boolean;
  size?: 'md' | 'lg';
}) {
  const id = useId();
  const s = Math.max(0, Math.min(100, score ?? 0)) / 100;
  // Centre of the disc: one radius below the line at 0, clear of it at 100.
  const cy = HORIZON + R - s * (2 * R + 10);
  // With no score yet the disc is still under the line; only first light shows.
  const lit = score === null ? 0.3 : 0.3 + s * 0.7;

  return (
    <svg
      class={`sun sun--${size} ${thinking ? 'is-thinking' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      style={{ '--sun-lit': String(lit) }}
    >
      <defs>
        <radialGradient id={`${id}-disc`} cx="38%" cy="34%" r="75%">
          <stop offset="0%" stop-color="#fff6e2" />
          <stop offset="55%" stop-color="#ffd29a" />
          <stop offset="100%" stop-color="#ff9a66" />
        </radialGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--dawn)" stop-opacity="0.5" />
          <stop offset="45%" stop-color="var(--dawn)" stop-opacity="0.14" />
          <stop offset="100%" stop-color="var(--dawn)" stop-opacity="0" />
        </radialGradient>
        {/* User-space units: a horizontal line has a zero-height bounding box. */}
        <linearGradient
          id={`${id}-line`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2={W}
          y1="0"
          y2="0"
        >
          <stop offset="0%" stop-color="var(--ink-3)" stop-opacity="0" />
          <stop offset="16%" stop-color="var(--ink-3)" stop-opacity="0.6" />
          <stop offset="50%" stop-color="var(--dawn)" />
          <stop offset="84%" stop-color="var(--ink-3)" stop-opacity="0.6" />
          <stop offset="100%" stop-color="var(--ink-3)" stop-opacity="0" />
        </linearGradient>
        <clipPath id={`${id}-sky`}>
          <rect x="0" y="0" width={W} height={HORIZON} />
        </clipPath>
      </defs>

      {/* Everything above the horizon. */}
      <g clip-path={`url(#${id}-sky)`}>
        <g class="sun__body" style={{ transform: `translateY(${cy}px)` }}>
          <circle class="sun__halo" cx={W / 2} cy="0" r={R * 2.6} fill={`url(#${id}-halo)`} />
          <circle class="sun__disc" cx={W / 2} cy="0" r={R} fill={`url(#${id}-disc)`} />
        </g>
      </g>

      {/* Its light on the water below. */}
      <g class="sun__wake" stroke="var(--dawn)" stroke-width="1.5" stroke-linecap="round">
        {SHIMMER.map((line) => (
          <line
            key={line.dy}
            x1={W / 2 - line.half}
            x2={W / 2 + line.half}
            y1={HORIZON + line.dy}
            y2={HORIZON + line.dy}
            opacity={line.opacity}
          />
        ))}
      </g>
      <line
        class="sun__horizon"
        x1="0"
        x2={W}
        y1={HORIZON}
        y2={HORIZON}
        stroke={`url(#${id}-line)`}
        stroke-width="1.2"
      />
    </svg>
  );
}

/**
 * The score over successive reviews of one note: proof that the edits
 * between them made it clearer (or did not).
 */
export function Sparkline({
  points,
  width = 120,
  height = 32
}: {
  points: Pick<EvaluationPoint, 'score'>[];
  width?: number;
  height?: number;
}) {
  const id = useId();
  if (points.length < 2) return null;
  const pad = 4;
  const step = (width - pad * 2) / (points.length - 1);
  const y = (score: number) => pad + (1 - score / 100) * (height - pad * 2);
  const coords = points.map((p, i) => [pad + i * step, y(p.score)] as const);
  const line = coords
    .map(([x, py], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${py.toFixed(1)}`)
    .join(' ');
  const last = coords[coords.length - 1]!;
  const first = coords[0]!;
  return (
    <svg
      class="spark"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="var(--dawn)" stop-opacity="0.22" />
          <stop offset="100%" stop-color="var(--dawn)" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${line} L${last[0].toFixed(1)} ${height} L${first[0].toFixed(1)} ${height} Z`}
        fill={`url(#${id}-fill)`}
      />
      <path class="spark__line" d={line} fill="none" />
      <circle class="spark__dot" cx={last[0]} cy={last[1]} r="2.5" />
    </svg>
  );
}
