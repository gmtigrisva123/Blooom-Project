import { addTick } from '../engine/ticker.js';
import { scroll, onViewportChange } from '../engine/scroll.js';
import { skyLook } from '../gl/sky.js';

/**
 * One light for the whole page. The sun (or, at night, the moon) the sky
 * shader draws is also what lights the glass in front of it: each pane's
 * bright rim turns to face the disc and its cast shadow falls away from it,
 * shifting as the day passes and as the pane scrolls past the light.
 *
 * Geometry is cached (read on resize only); each frame is arithmetic plus a
 * transform and an opacity per visible pane, and only when something moved.
 */
const panes = new Set();
let started = false;

function measure() {
  panes.forEach((p) => {
    const r = p.el.getBoundingClientRect();
    p.x = r.left + r.width / 2;
    p.y = r.top + r.height / 2 + window.scrollY;
    p.half = r.height / 2;
  });
}

function frame() {
  const sun = skyLook.sunScreen;
  const moon = skyLook.moonScreen;
  // Whichever disc is doing the lighting; neither in front means soft top light.
  const sunPower = Math.min(1, Math.max(0, (skyLook.sunDeg + 3) / 6));
  const src = sunPower > 0.02 ? sun : moon;
  const power = sunPower > 0.02 ? sunPower : 0.45 * skyLook.night;
  const lx = src.front ? src.u * scroll.vw : scroll.vw * 0.3;
  const ly = src.front ? (1 - src.v) * scroll.vh : -scroll.vh * 0.5;

  panes.forEach((p) => {
    const cy = p.y - scroll.y;
    if (cy + p.half < -80 || cy - p.half > scroll.vh + 80) return;
    const dx = lx - p.x;
    const dy = ly - cy;
    const d = Math.hypot(dx, dy) || 1;
    const turn = (Math.atan2(dx, -dy) * 180) / Math.PI;
    // Light close to the pane rakes across it; far away it barely moves the shadow.
    const reach = 10 + 22 * Math.min(1, d / (scroll.vh * 0.7));
    const sx = (-dx / d) * reach;
    const sy = (-dy / d) * reach;
    if (
      Math.abs(turn - p.turn) < 0.4 &&
      Math.abs(sx - p.sx) < 0.4 &&
      Math.abs(sy - p.sy) < 0.4 &&
      Math.abs(power - p.power) < 0.02
    )
      return;
    p.turn = turn;
    p.sx = sx;
    p.sy = sy;
    p.power = power;
    p.rim.style.transform = `rotate(${turn.toFixed(1)}deg)`;
    p.rim.style.opacity = (0.25 + 0.75 * power).toFixed(2);
    p.shade.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + 14).toFixed(1)}px, 0)`;
    p.shade.style.opacity = (0.3 + 0.5 * power).toFixed(2);
  });
}

/**
 * Light a pane.
 * @param {HTMLElement} el     the pane (used for its position)
 * @param {HTMLElement} rim    the rotating highlight inside its rim
 * @param {HTMLElement} shade  the cast shadow behind it
 * @returns {() => void} dispose
 */
export function lightPane(el, rim, shade) {
  const p = { el, rim, shade, x: 0, y: 0, half: 0, turn: 999, sx: 0, sy: 0, power: -1 };
  panes.add(p);
  if (!started) {
    started = true;
    onViewportChange(measure);
    document.fonts?.ready.then(measure);
    addTick(frame, 120);
  }
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  return () => {
    observer.disconnect();
    panes.delete(p);
  };
}
