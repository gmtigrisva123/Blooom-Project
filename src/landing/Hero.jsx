import { useMemo, useRef } from 'preact/hooks';
import { useScene, useNow } from '../lib/hooks.js';
import { steerSky, pinWindow } from './director.js';
import { seg, ease, clamp } from '../engine/math.js';
import { motion } from '../engine/motion.js';
import { scrollToY, scroll } from '../engine/scroll.js';
import { INSTRUMENTS, suggestionFor } from '../app/instruments.js';
import { href, linkHandler } from '../app/router.js';
import { prefetchRoom } from '../app/rooms.js';
import { hourOf, formatClock } from '../logic/format.js';
import { Icon } from '../ui/Icon.jsx';

const angle = (h) => ((h - 12) / 24) * Math.PI * 2;
const onDial = (h, r) => {
  const a = angle(h);
  return { x: 50 + r * Math.sin(a), y: 50 - r * Math.cos(a) };
};

/** The six instruments sit on a 24-hour dial at the hour they help most. */
function useSeeds() {
  return useMemo(
    () =>
      INSTRUMENTS.map((it, i) => {
        const a = angle(it.hour);
        return {
          it,
          ...onDial(it.hour, 46),
          dx: (Math.sin(a) * 0.6 + (i % 2 ? 0.35 : -0.25)) * 34,
          dy: -(18 + i * 7),
          spin: (i % 2 ? 1 : -1) * (14 + i * 5)
        };
      }),
    []
  );
}

function Dial({ nowHour }) {
  const ticks = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const major = i % 4 === 0;
    const r1 = major ? 452 : 462;
    ticks.push(
      <line
        key={i}
        x1={500 + Math.sin(a) * r1}
        y1={500 - Math.cos(a) * r1}
        x2={500 + Math.sin(a) * 470}
        y2={500 - Math.cos(a) * 470}
        class={major ? 'dial__tick dial__tick--major' : 'dial__tick'}
      />
    );
  }
  const labels = [
    ['12', 12],
    ['18', 18],
    ['00', 0],
    ['06', 6]
  ];
  const tip = {
    x: 500 + Math.sin(angle(nowHour)) * 470,
    y: 500 - Math.cos(angle(nowHour)) * 470
  };
  return (
    <svg class="dial__svg" viewBox="0 0 1000 1000">
      <circle cx="500" cy="500" r="470" class="dial__ring" />
      <circle cx="500" cy="500" r="430" class="dial__ring dial__ring--inner" />
      {ticks}
      {labels.map(([t, h]) => {
        const p = { x: 500 + Math.sin(angle(h)) * 405, y: 500 - Math.cos(angle(h)) * 405 };
        return (
          <text key={t} x={p.x} y={p.y + 9} class="dial__label" text-anchor="middle">
            {t}
          </text>
        );
      })}
      <line x1="500" y1="500" x2={tip.x} y2={tip.y} class="dial__needle" />
      <circle cx="500" cy="500" r="5" class="dial__hub" />
      <circle cx={tip.x} cy={tip.y} r="9" class="dial__tip" />
      <circle cx={tip.x} cy={tip.y} r="9" class="dial__pulse" />
    </svg>
  );
}

export function Hero() {
  const ref = useRef(null);
  const seeds = useSeeds();
  const now = useNow(30000);
  const nowHour = hourOf(now);
  const suggestion = suggestionFor(nowHour);
  const nowPos = onDial(nowHour, 37);

  useScene(ref, (p, s) => {
    steerSky(s, [5.25, 6.55], () => ({ horizon: 0.3 }));
    const el = ref.current;
    if (!el) return;
    const [lo, hi] = pinWindow(s);
    const e = motion.reduced ? 0 : clamp((p - lo) / (hi - lo), 0, 1.4);
    const vw = scroll.vw / 100;
    const vh = scroll.vh / 100;

    const fade = 1 - seg(e, 0.32, 0.82, ease.inOutSine);
    const lx = [-15, 11, -7];
    const ly = [-4, 0, 6];
    const k = ease.outCubic(Math.min(1, e));
    el.querySelectorAll('.hero__line').forEach((line, i) => {
      const scale = i === 1 ? 1 + k * 0.14 : 1 - k * 0.04;
      line.style.transform = `translate3d(${lx[i] * k * vw}px, ${ly[i] * k * vh}px, 0) scale(${scale})`;
      line.style.opacity = String(fade);
    });

    const early = 1 - seg(e, 0.02, 0.34, ease.inSine);
    const set = (sel, transform, opacity) => {
      const n = el.querySelector(sel);
      if (!n) return;
      n.style.transform = transform;
      n.style.opacity = String(opacity);
    };
    set('.hero__eyebrow', `translate3d(0, ${-e * 10 * vh}px, 0)`, early);
    set('.hero__lead', `translate3d(0, ${-e * 9 * vh}px, 0)`, early);
    set('.hero__foot', `translate3d(0, ${e * 6 * vh}px, 0)`, 1 - seg(e, 0, 0.18));
    set('.dial__rot', `rotate(${-e * 58}deg) scale(${1 + e * 0.32})`, 1 - seg(e, 0.3, 0.95));
    set(
      '.now-tag',
      `translate3d(${-e * 8 * vw}px, ${-e * 16 * vh}px, 0)`,
      1 - seg(e, 0.1, 0.45)
    );

    const drift = ease.inOutSine(Math.min(1, e * 1.1));
    el.querySelectorAll('.seed').forEach((seed, i) => {
      const d = seeds[i];
      seed.style.transform = `translate3d(${d.dx * drift * vw}px, ${d.dy * drift * vh}px, 0) rotate(${d.spin * drift}deg)`;
      seed.style.opacity = String(1 - seg(e, 0.45, 1));
    });
  });

  const start = () => {
    const el = document.getElementById('manifesto');
    if (el) scrollToY(el.getBoundingClientRect().top + scroll.y + scroll.vh * 0.2);
  };

  return (
    <section ref={ref} class="hero tone-light" id="top" aria-labelledby="hero-title">
      <div class="hero__stage">
        <div class="dial" aria-hidden="true">
          <div class="dial__rot">
            <Dial nowHour={nowHour} />
          </div>
          {seeds.map(({ it, x, y }, i) => (
            <span
              key={it.id}
              class="seed"
              style={{ left: `${x}%`, top: `${y}%`, '--accent': it.accent, '--i': i }}
            >
              <span class="seed__in">
                <span class="seed__dot" />
                <span class="seed__time">{it.time}</span>
                <span class="seed__name">{it.title}</span>
              </span>
            </span>
          ))}
          <span class="now-tag" style={{ left: `${nowPos.x}%`, top: `${nowPos.y}%` }}>
            <span class="now-tag__in">
              Bây giờ <strong>{formatClock(nowHour)}</strong>
            </span>
          </span>
        </div>

        <div class="hero__copy">
          <p class="hero__eyebrow">
            <span class="hero__eyebrow-time">05:30</span> Trước bình minh
          </p>
          <h1 class="hero__title" id="hero-title">
            <span class="hero__line">
              <span class="hero__in">Cho một ngày</span>
            </span>{' '}
            <span class="hero__line hero__line--em">
              <span class="hero__in">
                <em>dễ thở</em>
              </span>
            </span>{' '}
            <span class="hero__line">
              <span class="hero__in">hơn.</span>
            </span>
          </h1>
          <div class="hero__lead">
            <p>
              Không khí bẩn, tiền bay vèo, tim đập nhanh, bố mẹ già đi, đầu óc rối bời và những
              đêm trằn trọc. Blooom là sáu khí cụ nhỏ cho đúng sáu chuyện ấy — dùng một phút,
              rồi sống tiếp.
            </p>
            <div class="hero__actions">
              <button type="button" class="btn btn--primary btn--lg" onClick={start}>
                <span class="btn__label">Bắt đầu một ngày</span>
                <Icon name="arrowDown" size={18} class="btn__trail" />
              </button>
              <a
                class="btn btn--ghost btn--lg"
                href={href(suggestion.id)}
                onClick={linkHandler(suggestion.id)}
                onPointerEnter={() => prefetchRoom(suggestion.id)}
                style={{ '--accent': suggestion.accent }}
              >
                <span class="btn__label">
                  Lúc này: <em>{suggestion.title}</em>
                </span>
                <Icon name="arrowUpRight" size={18} class="btn__trail" />
              </a>
            </div>
          </div>
        </div>

        <div class="hero__foot">
          <ul class="pillars" role="list">
            <li>
              <Icon name="lock" size={15} /> Không tài khoản
            </li>
            <li>
              <Icon name="eyeOff" size={15} /> Không quảng cáo, không theo dõi
            </li>
            <li>
              <Icon name="heart" size={15} /> Miễn phí, mã nguồn mở
            </li>
          </ul>
          <button type="button" class="hero__cue" onClick={start}>
            <span>Cuộn để mặt trời mọc</span>
            <span class="hero__cue-line" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
