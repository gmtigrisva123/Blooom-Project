import { useMemo } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { caffeineCurve, SLEEP_THRESHOLD } from '../../logic/caffeine.js';
import { bedTimes, hypnogram } from '../../logic/sleep.js';
import { smoothPath, areaPath } from '../../lib/path.js';
import { formatClock } from '../../logic/format.js';
import { seg, ease, lerp } from '../../engine/math.js';
import { scroll } from '../../engine/scroll.js';

const inst = byId('dem-nay');

const W = 600;
const H = 230;
const FROM = 6;
const TO = 30;
const DOSES = [
  { t: 7.5, mg: 200 },
  { t: 15, mg: 100 }
];
const BED = 23;

export function DemNayChapter() {
  const chart = useMemo(() => {
    const curve = caffeineCurve(DOSES, 5, FROM, TO, 0.25);
    const max = 260;
    const x = (t) => ((t - FROM) / (TO - FROM)) * W;
    const y = (mg) => H - 16 - (mg / max) * (H - 40);
    const pts = curve.map((p) => ({ x: x(p.t), y: y(p.mg) }));
    const atBed = curve.reduce((best, p) =>
      Math.abs(p.t - BED) < Math.abs(best.t - BED) ? p : best
    );
    return {
      line: smoothPath(pts),
      area: areaPath(pts, H - 16),
      bedX: x(BED),
      bedY: y(atBed.mg),
      bedMg: Math.round(atBed.mg),
      thY: y(SLEEP_THRESHOLD),
      ticks: [6, 12, 18, 24, 30].map((t) => ({ x: x(t), label: formatClock(t) }))
    };
  }, []);

  const sleep = useMemo(() => {
    const pts = hypnogram(5, 30).map((p) => ({ x: 10 + p.x * 580, y: 14 + p.d * 96 }));
    return { d: smoothPath(pts, 0.8), options: bedTimes(6.5, 15, [6, 5, 4]) };
  }, []);

  const choreo = (l, { el }) => {
    if (!el) return;
    const vh = scroll.vh / 100;
    const draw = seg(l, 0.02, 0.4, ease.inOutCubic);
    const line = el.querySelector('.cf__line');
    if (line) line.style.strokeDashoffset = String(1 - draw);
    const area = el.querySelector('.cf__area');
    if (area) area.style.opacity = String(draw * 0.9);
    const mark = el.querySelector('.cf__bed');
    if (mark) mark.style.opacity = String(seg(l, 0.3, 0.42));
    const hyp = el.querySelector('.hyp__line');
    if (hyp) hyp.style.strokeDashoffset = String(1 - seg(l, 0.42, 0.78, ease.inOutCubic));
    el.querySelectorAll('.wake').forEach((w, i) => {
      const k = seg(l, 0.66 + i * 0.06, 0.8 + i * 0.06, ease.outBack);
      w.style.opacity = String(Math.min(1, k));
      w.style.transform = `translate3d(0, ${lerp(14, 0, k)}px, 0) scale(${lerp(0.9, 1, k)})`;
    });
    const wrap = el.querySelector('.night-o');
    if (wrap) {
      wrap.style.opacity = String(seg(l, -0.3, 0.02) * (1 - seg(l, 0.9, 1.2)));
      wrap.style.transform = `translate3d(0, ${(1 - seg(l, -0.3, 0.05, ease.outCubic)) * 6 * vh - seg(l, 0.86, 1.3, ease.inCubic) * 12 * vh}px, 0)`;
    }
  };

  return (
    <Chapter
      inst={inst}
      index={6}
      side="left"
      hours={inst.range}
      kicker="Ly bạc xỉu lúc ba giờ chiều"
      title={
        <>
          Ngủ lúc nào để <em>mai dậy không mệt?</em>
        </>
      }
      body="Caffeine cần khoảng năm tiếng để giảm một nửa: ly cà phê lúc 15:00 vẫn còn chừng một phần tư lúc 1 giờ sáng. Còn báo thức reo giữa giấc ngủ sâu thì ngủ đủ giờ vẫn dậy uể oải."
      fact="Đêm nay vẽ đường caffeine trong người bạn suốt ngày, rồi gợi ý giờ ngủ và giờ dậy khớp với những chu kỳ giấc ngủ chừng 90 phút."
      cta="Tính giờ ngủ"
      choreo={choreo}
    >
      <div class="night-o">
        <figure class="cf glass">
          <figcaption class="cf__cap">
            Caffeine trong người · cà phê phin 7:30, trà sữa 15:00
          </figcaption>
          <svg class="cf__svg" viewBox={`0 0 ${W} ${H}`}>
            <line x1="0" x2={W} y1={chart.thY} y2={chart.thY} class="cf__th" />
            <text x={W - 4} y={chart.thY - 6} class="cf__th-label" text-anchor="end">
              ngưỡng dễ ngủ ~50 mg
            </text>
            <path d={chart.area} class="cf__area" />
            <path d={chart.line} class="cf__line" pathLength="1" />
            <g class="cf__bed">
              <line x1={chart.bedX} x2={chart.bedX} y1="8" y2={H - 16} />
              <circle cx={chart.bedX} cy={chart.bedY} r="5" />
              <text x={chart.bedX + 8} y="20">
                23:00 · còn {chart.bedMg} mg
              </text>
            </g>
            {chart.ticks.map((t) => (
              <text key={t.label} x={t.x} y={H - 2} class="cf__tick" text-anchor="middle">
                {t.label}
              </text>
            ))}
          </svg>
        </figure>
        <figure class="hyp glass">
          <figcaption class="cf__cap">Năm chu kỳ ngủ, mỗi chu kỳ chừng 90 phút</figcaption>
          <svg class="hyp__svg" viewBox="0 0 600 124">
            <path d={sleep.d} class="hyp__line" pathLength="1" />
          </svg>
          <div class="wakes">
            {sleep.options.map((o) => (
              <span class="wake" key={o.cycles}>
                Ngủ {formatClock(o.bed)} → dậy 06:30 <small>{o.cycles} chu kỳ</small>
              </span>
            ))}
          </div>
        </figure>
      </div>
    </Chapter>
  );
}
