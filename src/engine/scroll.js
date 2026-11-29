import { addTick } from './ticker.js';
import { clamp, damp, ease } from './math.js';
import { motion, isTouch } from './motion.js';

/**
 * Smooth scrolling that never takes the page away from the browser.
 *
 * The document scrolls natively (scrollbar, keyboard, find-in-page, focus
 * and position: sticky all keep working); only wheel input is intercepted
 * and eased toward its target before being handed back via scrollTo().
 * Touch devices keep their own momentum and reduced-motion visitors get
 * plain native scrolling.
 *
 * `scroll.y` is the single source of truth for every scroll-linked effect,
 * updated once per frame before anything else reads it.
 */
export const scroll = {
  y: 0,
  target: 0,
  velocity: 0,
  limit: 0,
  vw: typeof innerWidth === 'number' ? innerWidth : 1280,
  vh: typeof innerHeight === 'number' ? innerHeight : 800,
  locked: false,
  get smooth() {
    return !isTouch && !motion.reduced;
  }
};

let wheeling = false;
let tween = null;
let lastSet = -1;
let nativeY = 0;
const resizeListeners = new Set();

export function onViewportChange(fn) {
  resizeListeners.add(fn);
  return () => resizeListeners.delete(fn);
}

function measure() {
  scroll.vw = innerWidth;
  scroll.vh = innerHeight;
  scroll.limit = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  scroll.target = clamp(scroll.target, 0, scroll.limit);
  resizeListeners.forEach((fn) => fn());
}

function setNative(y) {
  lastSet = Math.round(y);
  window.scrollTo(0, y);
}

function onWheel(e) {
  if (!scroll.smooth || scroll.locked || e.ctrlKey || e.defaultPrevented) return;
  // Nested scrollers (rooms, the menu, long text fields) keep native wheel.
  const t = e.target;
  if (t instanceof Element && t.closest('[data-scroll-native]')) return;
  let dy = e.deltaY;
  if (Math.abs(e.deltaX) > Math.abs(dy)) return;
  if (e.deltaMode === 1) dy *= 32;
  else if (e.deltaMode === 2) dy *= scroll.vh * 0.85;
  e.preventDefault();
  tween = null;
  if (!wheeling) scroll.target = scroll.y = nativeY;
  scroll.target = clamp(scroll.target + dy, 0, scroll.limit);
  wheeling = true;
}

function onScroll() {
  nativeY = window.scrollY;
  if ((wheeling || tween) && Math.abs(nativeY - lastSet) > 2) {
    // Someone else moved the page mid-animation (scrollbar drag, keyboard,
    // a focused field scrolling into view). They win.
    wheeling = false;
    tween = null;
  }
  if (!wheeling && !tween) scroll.target = nativeY;
}

/**
 * Animated jump used by the day rail, the menu and in-page links.
 * @param {number} y
 * @param {{ duration?: number, onDone?: () => void }} [opts]
 */
export function scrollToY(y, opts = {}) {
  const to = clamp(y, 0, scroll.limit);
  if (motion.reduced) {
    wheeling = false;
    tween = null;
    setNative(to);
    nativeY = scroll.y = scroll.target = to;
    opts.onDone?.();
    return;
  }
  const distance = Math.abs(to - scroll.y);
  const duration = opts.duration ?? clamp(0.6 + distance / 4000, 0.8, 2.2);
  wheeling = false;
  tween = { from: scroll.y, to, t: 0, duration, onDone: opts.onDone };
}

export function lockScroll(locked) {
  scroll.locked = locked;
  wheeling = false;
  tween = null;
  document.documentElement.classList.toggle('is-locked', locked);
}

let measureQueued = false;
export function refreshScroll() {
  if (measureQueued) return;
  measureQueued = true;
  requestAnimationFrame(() => {
    measureQueued = false;
    measure();
  });
}

export function initScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  nativeY = scroll.y = scroll.target = window.scrollY;
  refreshScroll();
  addEventListener('wheel', onWheel, { passive: false });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', refreshScroll);
  new ResizeObserver(refreshScroll).observe(document.body);

  addTick((dt) => {
    const prev = scroll.y;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.duration);
      scroll.y = tween.from + (tween.to - tween.from) * ease.inOutCubic(tween.t);
      setNative(scroll.y);
      if (tween.t >= 1) {
        const done = tween.onDone;
        tween = null;
        scroll.target = scroll.y;
        done?.();
      }
    } else if (wheeling) {
      scroll.y = damp(scroll.y, scroll.target, 7.5, dt);
      if (Math.abs(scroll.target - scroll.y) < 0.35) {
        scroll.y = scroll.target;
        wheeling = false;
      }
      setNative(scroll.y);
    } else {
      scroll.y = nativeY;
    }
    scroll.velocity = damp(scroll.velocity, (scroll.y - prev) / Math.max(dt, 1 / 240), 9, dt);
  }, -100);
}
