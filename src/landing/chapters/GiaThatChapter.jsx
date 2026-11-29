import { useMemo } from 'preact/hooks';
import { Chapter } from '../Chapter.jsx';
import { byId } from '../../app/instruments.js';
import { hourlyRate, priceInHours, workSpan } from '../../logic/money.js';
import { formatVnd, formatNumber } from '../../logic/format.js';
import { seg, ease } from '../../engine/math.js';
import { scroll } from '../../engine/scroll.js';

const inst = byId('gia-that');

const SAMPLE = { income: 12000000, hoursPerWeek: 44, commuteMinutes: 60, daysPerWeek: 5 };

const ITEMS = [
  { name: 'Ly trà sữa', price: 45000, x: 6, y: 8, depth: 0.9, tilt: -7 },
  { name: 'Chuyến xe công nghệ', price: 65000, x: 52, y: 2, depth: 0.75, tilt: 6 },
  { name: 'Netflix mỗi tháng', price: 260000, per: '/tháng', x: 60, y: 40, depth: 1, tilt: -3 },
  { name: 'Đôi giày mới', price: 1200000, x: 2, y: 50, depth: 0.85, tilt: 5 },
  { name: 'Điện thoại đời mới', price: 30000000, x: 30, y: 74, depth: 1.05, tilt: -5 }
];

export function GiaThatChapter() {
  const { rate } = hourlyRate(SAMPLE);
  const tags = useMemo(
    () =>
      ITEMS.map((it) => {
        const span = workSpan(priceInHours(it.price, rate));
        return { ...it, span };
      }),
    [rate]
  );
  const shoes = workSpan(priceInHours(1200000, rate));
  const rateText = formatVnd(Math.round(rate / 1000) * 1000);

  const choreo = (l, { el }) => {
    if (!el) return;
    const vh = scroll.vh / 100;
    el.querySelectorAll('.tag').forEach((tag, i) => {
      const it = ITEMS[i];
      const enter = seg(l, -0.4 + i * 0.06, -0.02 + i * 0.06, ease.outCubic);
      const flip = seg(l, 0.14 + i * 0.09, 0.3 + i * 0.09, ease.inOutCubic);
      const drift = (0.5 - l) * (14 + it.depth * 16);
      const out = seg(l, 0.86, 1.3, ease.inCubic);
      tag.style.transform = `translate3d(0, ${(drift - out * 30 * it.depth + (1 - enter) * 24) * vh * 0.6}px, 0) rotate(${it.tilt * (1 - flip * 0.6)}deg) scale(${it.depth})`;
      tag.style.opacity = String(enter * (1 - out));
      const inner = tag.firstElementChild;
      if (inner) inner.style.transform = `rotateY(${flip * 180}deg)`;
    });
    const r = el.querySelector('.rate');
    if (r) {
      r.style.opacity = String(seg(l, 0.08, 0.26) * (1 - seg(l, 0.86, 1.1)));
      r.style.transform = `translate3d(0, ${(1 - seg(l, 0.08, 0.3, ease.outCubic)) * 3 * vh}px, 0)`;
    }
  };

  return (
    <Chapter
      inst={inst}
      index={2}
      side="left"
      hours={inst.range}
      kicker="Nghỉ trưa, giỏ hàng đầy"
      title={
        <>
          Món này tốn của bạn <em>bao nhiêu giờ</em> đời?
        </>
      }
      body={`Lương 12 triệu, làm 44 giờ mỗi tuần, thêm một tiếng kẹt xe mỗi ngày: một giờ của bạn đáng khoảng ${rateText}. Đôi giày 1,2 triệu là ${formatNumber(shoes.value, 1)} ${shoes.unit}.`}
      fact="Giá thật quy mọi món ra giờ làm của chính bạn, soát các gói đăng ký đang âm thầm trừ tiền mỗi tháng, và cho thấy một thói quen nhỏ sẽ thành bao nhiêu sau mười năm."
      cta="Quy ra giờ làm"
      choreo={choreo}
    >
      {tags.map((t) => (
        <div
          class="tag"
          key={t.name}
          style={{ left: `${t.x}%`, top: `${t.y}%`, '--len': formatVnd(t.price).length }}
        >
          <div class="tag__flip">
            <div class="tag__face tag__front">
              <span class="tag__hole" />
              <span class="tag__name">{t.name}</span>
              <span class="tag__price">
                {formatVnd(t.price)}
                {t.per && <small>{t.per}</small>}
              </span>
            </div>
            <div class="tag__face tag__back">
              <span class="tag__hole" />
              <span class="tag__name">{t.name}</span>
              <span class="tag__hours">
                {formatNumber(t.span.value, 1)} <small>{t.span.unit}</small>
              </span>
            </div>
          </div>
        </div>
      ))}
      <p class="rate glass">
        1 giờ đời bạn ≈ <strong>{rateText}</strong>
      </p>
      <p class="ch__sample">Ví dụ: lương 12 triệu, 44 giờ/tuần, 1 giờ đi lại/ngày</p>
    </Chapter>
  );
}
