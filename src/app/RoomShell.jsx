import { useEffect, useRef, useState } from 'preact/hooks';
import { byId, INSTRUMENTS } from './instruments.js';
import { LOADERS, ROOM_SKY } from './rooms.js';
import { navigate, href } from './router.js';
import { useReveal, useDialog } from './overlay.js';
import { applyMeta } from './meta.js';
import { sky } from '../gl/stage.js';
import { toneAt } from '../gl/look.js';
import { hourOf } from '../logic/format.js';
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
    applyMeta(id);
    const t = setTimeout(() => sky.resetRates(), 2400);
    return () => clearTimeout(t);
  }, [id, inst, roomHour, initial]);

  useReveal(ref, closing, onClosed);
  useDialog(ref, { key: id, closing, onClose });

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
            <span class="room__crumb-time">{inst.time}</span> · công cụ {index + 1}/6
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
              <p>Không tải được công cụ này. Có thể mạng vừa chập chờn.</p>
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
