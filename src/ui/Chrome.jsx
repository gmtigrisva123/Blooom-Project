import { useEffect, useRef } from 'preact/hooks';
import { Logo } from './Logo.jsx';
import { Icon } from './Icon.jsx';
import { useFrame } from '../lib/hooks.js';
import { sky } from '../gl/stage.js';
import { toneAt } from '../gl/palette.js';
import { formatClock } from '../logic/format.js';
import { INSTRUMENTS } from '../app/instruments.js';
import { BASE, navigate } from '../app/router.js';
import { scrollToY, scroll } from '../engine/scroll.js';

const DIGITS = '0123456789'.split('');

/**
 * The journey clock: four odometer wheels that roll to whatever hour the sky
 * is showing. Written straight to the DOM from the frame loop; it never
 * re-renders.
 */
export function Clock() {
  const ref = useRef(null);
  const last = useRef('');
  useFrame(() => {
    const text = formatClock(sky.cur.hour);
    if (text === last.current || !ref.current) return;
    last.current = text;
    const strips = ref.current.querySelectorAll('.clock__strip');
    const d = text.replace(':', '');
    for (let i = 0; i < 4; i++)
      strips[i].style.transform = `translate3d(0, ${-Number(d[i]) * 10}%, 0)`;
    ref.current.setAttribute('data-time', text);
  }, 60);
  const wheel = (key) => (
    <span class="clock__wheel" key={key}>
      <span class="clock__strip">
        {DIGITS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
  return (
    <span class="clock" ref={ref} aria-hidden="true">
      {wheel('a')}
      {wheel('b')}
      <span class="clock__colon">:</span>
      {wheel('c')}
      {wheel('d')}
    </span>
  );
}

/** Keeps the chrome's ink readable against whatever sky is behind it. */
function useSkyTone(ref, enabled = true) {
  const tone = useRef('');
  useFrame(() => {
    if (!enabled || !ref.current) return;
    const t = toneAt(sky.cur.hour);
    if (t === tone.current) return;
    tone.current = t;
    ref.current.classList.toggle('tone-light', t === 'light');
    ref.current.classList.toggle('tone-dark', t === 'dark');
  }, 61);
}

export function Header({ menuOpen, onMenu, hidden }) {
  const ref = useRef(null);
  useSkyTone(ref);
  const toTop = (e) => {
    e.preventDefault();
    if (location.pathname !== BASE) navigate('');
    scrollToY(0);
  };
  return (
    <header ref={ref} class={`bar ${hidden ? 'is-hidden' : ''}`}>
      <a class="bar__brand glass" href={BASE} onClick={toTop}>
        <Logo label="Blooom — về đầu ngày" />
      </a>
      <div class="bar__clock glass" title="Giờ của bầu trời trên trang">
        <Icon name="sun" size={16} class="bar__clock-icon" />
        <Clock />
      </div>
      <button
        type="button"
        class="bar__menu glass"
        aria-expanded={menuOpen}
        aria-controls="menu"
        aria-label={menuOpen ? 'Đóng danh sách khí cụ' : 'Mở danh sách sáu khí cụ'}
        onClick={onMenu}
      >
        <span class="bar__menu-label">{menuOpen ? 'Đóng' : 'Khí cụ'}</span>
        <span class={`burger ${menuOpen ? 'is-open' : ''}`} aria-hidden="true">
          <i />
          <i />
        </span>
      </button>
    </header>
  );
}

/** Jump the journey to an instrument's chapter, landing in its pinned rest. */
export function goToChapter(id) {
  const el = document.getElementById(`ch-${id}`);
  if (!el) return;
  const top = el.getBoundingClientRect().top + scroll.y;
  scrollToY(top + Math.max(0, el.offsetHeight - scroll.vh) * 0.32);
}

/** Desktop-only rail: the day's six stops, the current one lit. */
export function DayRail({ hidden }) {
  const ref = useRef(null);
  const active = useRef(-1);
  useSkyTone(ref);
  const away = useRef(false);
  useFrame(() => {
    if (!ref.current) return;
    const raw = sky.target.hour;
    const isAway = raw < 6.6 || raw >= 23.95 || raw < 4;
    if (isAway !== away.current) {
      away.current = isAway;
      ref.current.classList.toggle('is-away', isAway);
    }
    // Light the chapter whose stretch of sky the page is in.
    const h = raw < 4 ? raw + 24 : raw;
    let idx = -1;
    INSTRUMENTS.forEach((it, i) => {
      if (h >= it.range[0]) idx = i;
    });
    if (idx === active.current) return;
    active.current = idx;
    ref.current.querySelectorAll('.rail__stop').forEach((el, i) => {
      el.classList.toggle('is-active', i === idx);
      el.classList.toggle('is-past', i < idx);
    });
  }, 62);
  return (
    <nav
      ref={ref}
      class={`rail ${hidden ? 'is-hidden' : ''}`}
      aria-label="Các chặng trong ngày"
    >
      <ol role="list">
        {INSTRUMENTS.map((it) => (
          <li key={it.id}>
            <a
              class="rail__stop"
              href={`#ch-${it.id}`}
              style={{ '--accent': it.accent }}
              onClick={(e) => {
                e.preventDefault();
                goToChapter(it.id);
              }}
            >
              <span class="rail__time">{it.time}</span>
              <span class="rail__dot" aria-hidden="true" />
              <span class="rail__name">{it.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Menu({ open, onClose }) {
  const ref = useRef(null);
  const lastFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    lastFocus.current = document.activeElement;
    const panel = ref.current;
    requestAnimationFrame(() => panel?.querySelector('a, button')?.focus());
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll('a, button')];
      const first = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  return (
    <div
      id="menu"
      ref={ref}
      class={`menu tone-light ${open ? 'is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Sáu khí cụ"
      aria-hidden={!open}
      inert={!open}
      data-scroll-native
    >
      <div class="menu__inner">
        <p class="menu__eyebrow">Sáu khí cụ, xếp theo giờ trong ngày</p>
        <ol class="menu__list" role="list">
          {INSTRUMENTS.map((it, i) => (
            <li key={it.id} style={{ '--i': i, '--accent': it.accent }}>
              <a
                class="menu__item"
                href={BASE + it.id}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey) return;
                  e.preventDefault();
                  onClose();
                  navigate(it.id, { from: e });
                }}
              >
                <span class="menu__time">{it.time}</span>
                <span class="menu__title">{it.title}</span>
                <span class="menu__line">{it.tagline}</span>
                <Icon name="arrowUpRight" size={26} class="menu__arrow" />
              </a>
            </li>
          ))}
        </ol>
        <div class="menu__foot">
          <button
            type="button"
            class="menu__link"
            onClick={() => {
              onClose();
              navigate('');
              scrollToY(0);
            }}
          >
            <Icon name="refresh" size={16} /> Về đầu ngày
          </button>
          <span class="menu__note">
            <Icon name="lock" size={16} /> Không tài khoản · Dữ liệu ở lại trong máy bạn
          </span>
        </div>
      </div>
    </div>
  );
}
