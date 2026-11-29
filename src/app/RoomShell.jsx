import { useEffect, useRef, useState } from 'preact/hooks';
import { byId, INSTRUMENTS } from './instruments.js';
import { LOADERS, ROOM_SKY } from './rooms.js';
import { origin, navigate, href } from './router.js';
import { sky } from '../gl/stage.js';
import { toneAt } from '../gl/palette.js';
import { hourOf } from '../logic/format.js';
import { motion } from '../engine/motion.js';
import { Icon } from '../ui/Icon.jsx';

/**
 * The frame every instrument opens in: a full-screen layer over the living
 * sky, revealed as a circle growing from whatever was clicked. It owns the
 * dialog semantics (focus, Escape, inert background) and the sky's framing;
 * the instrument inside only supplies its body.
 */
export function RoomShell({ id, params, closing, initial, onClosed, onClose }) {
  const inst = byId(id);
  const ref = useRef(null);
  const [Body, setBody] = useState(null);
  const [failed, setFailed] = useState(false);
  const roomHour = inst.sky === 'live' ? hourOf(new Date()) : inst.sky;
  const tone = toneAt(roomHour);

  // Load the instrument.
  useEffect(() => {
    let alive = true;
    setBody(null);
    setFailed(false);
    LOADERS[id]()
      .then((m) => alive && setBody(() => m.default))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [id]);

  // Frame the sky for this room.
  useEffect(() => {
    sky.rates.hour = 1.3;
    sky.setOrbColors(inst.core, inst.accent);
    sky.set({
      hour: roomHour,
      orb: 0,
      rings: 0,
      haze: 0,
      cloud: 0.8,
      pointer: 0.6,
      bodyShift: 1,
      ...ROOM_SKY[id]
    });
    if (initial) sky.snap();
    document.title = `${inst.title} — Blooom`;
    const t = setTimeout(() => sky.resetRates(), 2400);
    return () => clearTimeout(t);
  }, [id, inst, roomHour, initial]);

  // Reveal / conceal.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const x = `${(origin.x * 100).toFixed(1)}%`;
    const y = `${(origin.y * 100).toFixed(1)}%`;
    const veil = el.querySelector('.room__veil');
    const duration = motion.reduced ? 1 : closing ? 700 : 1000;
    const frames = [
      { clipPath: `circle(0% at ${x} ${y})` },
      { clipPath: `circle(150% at ${x} ${y})` }
    ];
    const anim = el.animate(closing ? frames.slice().reverse() : frames, {
      duration,
      easing: closing ? 'cubic-bezier(0.65, 0, 0.35, 1)' : 'cubic-bezier(0.16, 1, 0.3, 1)',
      fill: 'both'
    });
    veil?.animate([{ opacity: closing ? 1 : 0 }, { opacity: closing ? 0 : 1 }], {
      duration,
      fill: 'both'
    });
    if (closing) anim.finished.then(onClosed, onClosed);
    return () => anim.cancel();
  }, [closing, onClosed]);

  // Dialog behaviour: focus in, Escape out, Tab stays inside.
  useEffect(() => {
    const el = ref.current;
    if (!el || closing) return undefined;
    const back = origin.el;
    el.querySelector('.room__title')?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
      if (e.key !== 'Tab') return;
      const focusables = [
        ...el.querySelectorAll(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex="0"]'
        )
      ].filter((n) => n.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [id, closing, onClose]);

  const index = INSTRUMENTS.indexOf(inst);
  const next = INSTRUMENTS[(index + 1) % INSTRUMENTS.length];

  return (
    <div
      ref={ref}
      class={`room room--${id} tone-${tone} ${closing ? 'is-closing' : ''}`}
      style={{ '--accent': inst.accent, '--core': inst.core }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-title"
    >
      <div class="room__veil" aria-hidden="true" />
      <div class="room__scroll" data-scroll-native>
        <header class="room__bar">
          <button type="button" class="room__back glass" onClick={onClose}>
            <Icon name="arrowLeft" size={18} />
            <span>Về hành trình</span>
          </button>
          <span class="room__crumb">
            <span class="room__crumb-time">{inst.time}</span> · khí cụ {index + 1}/6
          </span>
        </header>

        <div class="room__head">
          <p class="room__problem">{inst.problem}</p>
          <h1 class="room__title" id="room-title" tabIndex={-1}>
            {inst.title}
          </h1>
          <p class="room__tagline">{inst.tagline}</p>
        </div>

        <div class="room__body">
          {failed ? (
            <div class="room__error glass">
              <p>Không tải được khí cụ này. Có thể mạng vừa chập chờn.</p>
              <button type="button" class="btn btn--primary" onClick={() => location.reload()}>
                <Icon name="refresh" size={18} />
                <span class="btn__label">Tải lại trang</span>
              </button>
            </div>
          ) : Body ? (
            <Body inst={inst} params={params} />
          ) : (
            <div class="room__loading" aria-live="polite">
              <span class="room__spinner" aria-hidden="true" />
              <span class="sr-only">Đang mở {inst.title}</span>
            </div>
          )}
        </div>

        <footer class="room__foot">
          <a
            class="room__next glass"
            href={href(next.id)}
            style={{ '--accent': next.accent }}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              navigate(next.id, { replace: true, from: e });
            }}
          >
            <span class="room__next-label">Tiếp theo trong ngày</span>
            <span class="room__next-title">
              <span class="room__next-time">{next.time}</span> {next.title}
            </span>
            <Icon name="arrowRight" size={22} />
          </a>
          <a
            class="room__home"
            href={href('')}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              onClose();
            }}
          >
            Xem lại cả hành trình một ngày
          </a>
        </footer>
      </div>
    </div>
  );
}
