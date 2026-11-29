import { useMemo } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { seg, ease, lerp } from '../../engine/math.js';
import { smoothPath } from '../../lib/path.js';
import { scroll } from '../../engine/scroll.js';

const inst = byId('go-roi');

const N = 72;

/** A knotted ball of thread and the calm line it becomes. */
function threadShapes() {
  const tangled = [];
  const calm = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    tangled.push({
      x:
        300 + 128 * Math.sin(i * 0.43 + 0.5) + 62 * Math.cos(i * 1.17) + 22 * Math.sin(i * 2.9),
      y: 290 + 112 * Math.cos(i * 0.37) + 58 * Math.sin(i * 1.31 + 1) + 22 * Math.cos(i * 3.1)
    });
    calm.push({ x: 20 + t * 560, y: 300 + Math.sin(t * Math.PI * 3) * 26 * (1 - t * 0.4) });
  }
  // The ends lead off-stage so the ball reads as one long thread.
  tangled[0] = { x: 30, y: 430 };
  tangled[N - 1] = { x: 570, y: 190 };
  return { tangled, calm };
}

const WORRIES = [
  { text: 'hạn nộp bài thứ Hai', x: 2, y: 12 },
  { text: 'tiền nhà tháng này', x: 60, y: 6 },
  { text: 'câu nói lỡ lời hồi chiều', x: 8, y: 76 },
  { text: 'mai họp lúc 8 giờ', x: 64, y: 82 },
  { text: 'nó có giận mình không?', x: 66, y: 40 },
  { text: 'chưa gọi cho mẹ', x: 0, y: 44 }
];

export function GoRoiChapter() {
  const { tangled, calm } = useMemo(threadShapes, []);

  const choreo = (l, { el }) => {
    if (!el) return;
    const pts = new Array(N);
    for (let i = 0; i < N; i++) {
      const d = i / N;
      const k = seg(l, 0.08 + d * 0.38, 0.36 + d * 0.38, ease.inOutCubic);
      pts[i] = { x: lerp(tangled[i].x, calm[i].x, k), y: lerp(tangled[i].y, calm[i].y, k) };
    }
    const d = smoothPath(pts);
    el.querySelectorAll('.thread__path').forEach((p) => p.setAttribute('d', d));
    el.style.setProperty('--calm', seg(l, 0.62, 0.86).toFixed(3));
    const vh = scroll.vh / 100;
    el.querySelectorAll('.worry').forEach((w, i) => {
      const go = seg(l, 0.14 + i * 0.075, 0.36 + i * 0.075, ease.inCubic);
      const enter = seg(l, -0.35 + i * 0.04, -0.02 + i * 0.04, ease.outCubic);
      w.style.opacity = String(enter * (1 - go));
      w.style.transform = `translate3d(0, ${(-go * 22 + (1 - enter) * 6) * vh}px, 0)`;
      w.style.filter = go > 0.01 ? `blur(${(go * 6).toFixed(1)}px)` : '';
    });
    const svg = el.querySelector('.thread');
    if (svg) {
      svg.style.opacity = String(seg(l, -0.3, 0.02) * (1 - seg(l, 0.9, 1.2)));
      svg.style.transform = `translate3d(0, ${-seg(l, 0.86, 1.3, ease.inCubic) * 12 * vh}px, 0)`;
    }
  };

  const initial = smoothPath(tangled);

  return (
    <Chapter
      inst={inst}
      index={5}
      side="right"
      hours={inst.range}
      kicker="Tắt đèn rồi, đầu vẫn chạy"
      title={
        <>
          Trút ra. <em>Gỡ từng sợi.</em> Buông điều không thuộc về mình.
        </>
      }
      body="Hạn nộp bài, tiền nhà, câu nói lỡ lời hồi chiều... Những suy nghĩ chưa được đặt xuống sẽ cứ quay vòng trong đầu cho tới khuya."
      fact="Một thí nghiệm năm 2018 ở Đại học Baylor: người dành năm phút viết ra những việc cần làm trước khi ngủ đã ngủ nhanh hơn khoảng chín phút."
      cta="Gỡ rối đêm nay"
      choreo={choreo}
    >
      <svg class="thread" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid meet">
        <path class="thread__path thread__path--glow" d={initial} />
        <path class="thread__path" d={initial} />
      </svg>
      {WORRIES.map((w) => (
        <span class="worry" key={w.text} style={{ left: `${w.x}%`, top: `${w.y}%` }}>
          {w.text}
        </span>
      ))}
    </Chapter>
  );
}
