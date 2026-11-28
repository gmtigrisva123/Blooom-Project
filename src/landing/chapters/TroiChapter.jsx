import { useMemo, useRef } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { scoreHour, aqiBand, pm25ToAqi, bestWindow, reasonLine } from '../../logic/air.js';
import { seg, ease, lerp, smoothstep, rng } from '../../engine/math.js';
import { scroll } from '../../engine/scroll.js';
import { useFrame } from '../../lib/hooks.js';
import { formatClock } from '../../logic/format.js';
import { Icon } from '../../ui/Icon.jsx';

const inst = byId('troi');

/**
 * A plausible Hanoi winter day, hour by hour: fine dust piles up overnight
 * under the inversion and peaks around dawn, the afternoon clears, the
 * evening fills again. Values: PM2.5 µg/m³, feels-like °C, humidity %, UV.
 */
const SAMPLE = [
  [74, 19, 82, 0],
  [78, 19, 83, 0],
  [80, 18, 84, 0],
  [82, 18, 85, 0],
  [84, 18, 85, 0],
  [88, 18, 86, 0],
  [92, 18, 86, 0],
  [85, 19, 84, 0.5],
  [70, 21, 78, 1.5],
  [55, 23, 70, 3],
  [42, 25, 62, 4.5],
  [33, 26, 56, 5.5],
  [26, 27, 52, 6],
  [18, 28, 50, 5.5],
  [14, 28, 50, 4.5],
  [12, 27, 52, 3],
  [13, 26, 55, 1.5],
  [16, 24, 60, 0.5],
  [22, 23, 66, 0],
  [35, 22, 70, 0],
  [48, 21, 74, 0],
  [58, 20, 77, 0],
  [65, 20, 79, 0],
  [70, 19, 80, 0]
];

function sampleDay() {
  return SAMPLE.map(([pm25, feels, humidity, uv], hour) => ({
    hour,
    temp: feels - 1,
    feels,
    humidity,
    rainProb: 5,
    rain: 0,
    uv,
    wind: 9,
    cloud: 25,
    isDay: hour >= 6 && hour < 17,
    pm25,
    aqi: pm25ToAqi(pm25)
  }));
}

// Where each card rests once the deck has fanned out (percent of the stage).
const CARDS = [
  { id: 'run', name: 'Chạy bộ', icon: 'run', x: 2, y: 10 },
  { id: 'air', name: 'Mở cửa sổ', icon: 'window', x: 38, y: 36 },
  { id: 'laundry', name: 'Phơi đồ', icon: 'shirt', x: 6, y: 62 }
];

// Offsets of the stacked deck, relative to each card's resting place.
const DECK = [
  { x: 14, y: 30, r: -9, r2: -4 },
  { x: -18, y: 4, r: 3, r2: 3 },
  { x: 8, y: -26, r: 10, r2: -2 }
];

function Dust({ state }) {
  const ref = useRef(null);
  const parts = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 140 }, () => ({
      x: r(),
      y: r(),
      z: 0.3 + r() * 0.7,
      s: 0.4 + r() * 1.6,
      v: 0.004 + r() * 0.012,
      ph: r() * 6.28
    }));
  }, []);
  useFrame((dt, t) => {
    const c = ref.current;
    if (!c || !state.visible) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const density = state.density;
    if (density < 0.01) return;
    for (const p of parts) {
      p.x += p.v * dt * p.z;
      if (p.x > 1.05) p.x = -0.05;
      const x = p.x * w;
      const y = (p.y + Math.sin(t * 0.5 + p.ph) * 0.02) * h;
      ctx.globalAlpha = density * 0.55 * p.z;
      ctx.fillStyle = '#5b4a3a';
      ctx.beginPath();
      ctx.arc(x, y, p.s * p.z * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, 70);
  return <canvas ref={ref} class="dust" />;
}

export function TroiChapter() {
  const day = useMemo(sampleDay, []);
  const cards = useMemo(
    () =>
      CARDS.map((c) => {
        const w = bestWindow(day, c.id);
        return {
          ...c,
          scores: day.map((h) => scoreHour(h, c.id)),
          window: w
            ? `${formatClock(w.hours[0].hour)} – ${formatClock(w.hours.at(-1).hour + 1)}`
            : '—',
          why: w ? reasonLine(w.hours[Math.floor(w.hours.length / 2)]) : ''
        };
      }),
    [day]
  );
  const dust = useRef({ visible: false, density: 1 }).current;
  const shownAqi = useRef(-1);

  const choreo = (l, { el }) => {
    if (!el) return;
    dust.visible = l > -0.6 && l < 1.5;
    dust.density = 1 - seg(l, 0.05, 0.55, ease.inOutSine);
    const vh = scroll.vh / 100;

    const aqi = Math.round(lerp(168, 38, seg(l, 0.02, 0.5, ease.inOutCubic)));
    if (aqi !== shownAqi.current) {
      shownAqi.current = aqi;
      const band = aqiBand(aqi);
      const num = el.querySelector('.gauge__num');
      const label = el.querySelector('.gauge__band-label');
      if (num) num.textContent = String(aqi);
      if (label) label.textContent = band.label;
      el.style.setProperty('--band', band.color);
      el.querySelector('.gauge__time').textContent = aqi > 100 ? '06:30 sáng' : '16:30 chiều';
    }
    const g = el.querySelector('.gauge');
    if (g) {
      g.style.opacity = String(seg(l, -0.3, 0.02) * (1 - seg(l, 0.9, 1.15)));
      g.style.transform = `translate3d(0, ${(1 - seg(l, -0.3, 0.05)) * 6 * vh - seg(l, 0.85, 1.3) * 14 * vh}px, 0)`;
    }

    const fan = seg(l, 0.12, 0.52, ease.outCubic);
    el.querySelectorAll('.fcard').forEach((card, i) => {
      const d = DECK[i];
      const k = 1 - fan;
      const out = seg(l, 0.84 + i * 0.03, 1.3, ease.inCubic);
      const tx = d.x * k;
      const ty = d.y * k - out * (18 + i * 9);
      const rot = d.r * k + d.r2 * fan;
      card.style.transform = `translate3d(${tx}%, ${ty}%, 0) rotate(${rot}deg) scale(${0.94 + 0.06 * fan})`;
      card.style.opacity = String(seg(l, -0.35 + i * 0.05, -0.05 + i * 0.05) * (1 - out));
    });
  };

  return (
    <Chapter
      inst={inst}
      index={1}
      side="right"
      hours={inst.range}
      program={(c) => ({
        horizon: lerp(0.16, -0.42, smoothstep(0, 0.42, c)),
        haze: 0.72 * (1 - smoothstep(0.14, 0.58, c))
      })}
      kicker="Định chạy bộ buổi sáng?"
      title={
        <>
          Trời hôm nay, <em>giờ nào</em> thở được?
        </>
      }
      body="Mùa đông ở Hà Nội, bụi mịn thường dày nhất lúc sáng sớm và đêm muộn — đúng giờ nhiều người ra ngoài tập. Ở Sài Gòn, nắng trưa có ngày đẩy chỉ số UV lên mức cực cao."
      fact="Blooom đọc dự báo bụi mịn PM2.5, nhiệt độ cảm nhận, UV và khả năng mưa theo từng giờ, rồi chỉ ra khung giờ tốt nhất để chạy bộ, mở cửa sổ, phơi đồ hay cho bé ra ngoài."
      cta="Xem trời hôm nay"
      choreo={choreo}
    >
      <Dust state={dust} />
      <div class="gauge glass">
        <span class="gauge__label">Bụi mịn ngoài trời · AQI</span>
        <span class="gauge__num">168</span>
        <span class="gauge__band">
          <i />
          <span class="gauge__band-label">Xấu</span>
          <span class="gauge__time">06:30 sáng</span>
        </span>
      </div>
      {cards.map((c, i) => (
        <div
          class="fcard glass"
          key={c.id}
          style={{ '--i': i, '--x': `${c.x}%`, '--y': `${c.y}%` }}
        >
          <span class="fcard__head">
            <Icon name={c.icon} size={18} /> {c.name}
          </span>
          <span class="fcard__label">Khung giờ đẹp nhất</span>
          <span class="fcard__time">{c.window}</span>
          <svg class="fcard__bars" viewBox="0 0 240 36" preserveAspectRatio="none">
            {c.scores.map((s, h) => (
              <rect
                key={h}
                x={h * 10 + 1}
                y={36 - Math.max(3, (s / 100) * 34)}
                width="8"
                height={Math.max(3, (s / 100) * 34)}
                rx="2"
                class={s >= 65 ? 'bar bar--good' : s >= 40 ? 'bar bar--ok' : 'bar'}
              />
            ))}
          </svg>
          <span class="fcard__axis">
            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>24</span>
          </span>
          <span class="fcard__why">{c.why}</span>
        </div>
      ))}
      <p class="ch__sample">Ví dụ minh hoạ · một ngày đông ở Hà Nội</p>
    </Chapter>
  );
}
