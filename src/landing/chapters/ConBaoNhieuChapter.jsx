import { useMemo, useRef } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { timeTogether } from '../../logic/life.js';
import { formatNumber } from '../../logic/format.js';
import { seg, ease, rng } from '../../engine/math.js';
import { scroll } from '../../engine/scroll.js';

const inst = byId('con-bao-nhieu');

const SAMPLE = { age: 55, visitsPerYear: 2, daysPerVisit: 5 };

/** 365 faint dots for a year at home; the days left together fill in over them. */
function drawDays(canvas, shown, total) {
  if (!canvas) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cols = 25;
  const rows = Math.ceil(365 / cols);
  const gap = Math.min(w / cols, h / rows);
  const r = gap * 0.28;
  const ox = (w - gap * cols) / 2 + gap / 2;
  const oy = (h - gap * rows) / 2 + gap / 2;
  for (let i = 0; i < 365; i++) {
    const x = ox + (i % cols) * gap;
    const y = oy + Math.floor(i / cols) * gap;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (i < shown) {
      ctx.fillStyle = '#ffad8f';
      ctx.fill();
    } else {
      ctx.strokeStyle = i < total ? 'rgba(255,173,143,0.35)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

export function ConBaoNhieuChapter() {
  const t = timeTogether(SAMPLE);
  const total = Math.round(t.days);
  const lanterns = useMemo(() => {
    const r = rng(19);
    return Array.from({ length: 9 }, (_, i) => ({
      x: 4 + ((i * 11.3) % 92) + r() * 4,
      speed: 0.7 + r() * 0.8,
      size: 0.6 + r() * 0.65,
      sway: 1 + r() * 2.5,
      phase: r() * 6.28,
      start: 0.95 + r() * 0.5
    }));
  }, []);
  const last = useRef(-1);
  const canvasRef = useRef(null);

  const choreo = (l, { el }) => {
    if (!el) return;
    const vh = scroll.vh / 100;
    el.querySelectorAll('.lantern').forEach((n, i) => {
      const d = lanterns[i];
      const y = (d.start - (l + 0.5) * d.speed * 0.9) * 100;
      const x = Math.sin(l * 6 * d.sway + d.phase) * 1.6;
      n.style.transform = `translate3d(${x}vw, ${y * vh}px, 0) scale(${d.size})`;
    });
    const fill = seg(l, 0.12, 0.62, ease.inOutSine);
    const shown = Math.round(total * fill);
    if (shown !== last.current) {
      last.current = shown;
      drawDays(canvasRef.current ?? el.querySelector('canvas'), shown, total);
      const num = el.querySelector('.days__num');
      if (num) num.textContent = formatNumber(shown);
    }
    const box = el.querySelector('.days');
    if (box) {
      box.style.opacity = String(seg(l, -0.25, 0.08) * (1 - seg(l, 0.88, 1.15)));
      box.style.transform = `translate3d(0, ${(1 - seg(l, -0.25, 0.1, ease.outCubic)) * 8 * vh - seg(l, 0.85, 1.3) * 10 * vh}px, 0)`;
    }
    const vs = el.querySelector('.days__vs');
    if (vs) vs.style.opacity = String(seg(l, 0.6, 0.72));
  };

  return (
    <Chapter
      inst={inst}
      index={4}
      side="left"
      hours={inst.range}
      kicker="Mẹ gọi, bạn bảo: con đang bận"
      title={
        <>
          Bạn còn <em>bao nhiêu lần Tết</em> bên bố mẹ?
        </>
      }
      body={`Làm xa nhà, mỗi năm về hai lần, mỗi lần năm ngày. Nếu bố mẹ đang 55 tuổi, theo tuổi thọ trung bình, hai bên còn khoảng ${formatNumber(Math.round(total / 10) * 10)} ngày gặp nhau — ít hơn số ngày bạn ở cạnh họ trong năm 17 tuổi.`}
      fact="Còn bao nhiêu lần tính số ngày bên người thân theo nhịp về thăm của bạn, rồi chỉ ra mỗi thay đổi nhỏ — thêm một chuyến về, một cuộc gọi mỗi tuần — cộng thêm được bao nhiêu."
      cta="Đếm ngày bên nhau"
      choreo={choreo}
    >
      {lanterns.map((d, i) => (
        <span class="lantern" key={i} style={{ left: `${d.x}%` }}>
          <span class="lantern__body" />
        </span>
      ))}
      <div class="days glass">
        <canvas class="days__canvas" ref={canvasRef} />
        <p class="days__count">
          <span class="days__num">0</span> ngày
        </p>
        <p class="days__cap">còn lại bên bố mẹ · về 2 lần/năm · mỗi lần 5 ngày</p>
        <p class="days__vs">
          <i class="days__ghost" /> 365 chấm mờ: một năm sống chung nhà
        </p>
      </div>
    </Chapter>
  );
}
