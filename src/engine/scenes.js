import { addTick } from './ticker.js';
import { scroll, onViewportChange } from './scroll.js';
import { clamp } from './math.js';

/**
 * Scroll scenes: an element plus a function of its scroll progress.
 *
 * Progress is the "pass" of the element through the viewport: 0 when its top
 * edge touches the bottom of the screen, 1 when its bottom edge leaves the
 * top. A section three screens tall is therefore pinned (via CSS sticky)
 * between p = 0.25 and p = 0.75, which is where choreographies put their
 * resting composition.
 *
 * Layout is read only when something can have moved (resize, fonts, content
 * size). Each frame is pure arithmetic on cached numbers plus the writes the
 * scene itself makes, so scenes never force a synchronous layout.
 */

const scenes = new Set();
let dirty = true;
let paused = false;

/**
 * @typedef {object} Scene
 * @property {Element} el
 * @property {number} top     document offset of the element
 * @property {number} height
 * @property {number} p       last progress delivered
 * @property {boolean} live
 * @property {(p: number, s: Scene) => void} update
 */

/**
 * @param {Element} el
 * @param {(p: number, s: Scene) => void} update
 * @returns {() => void} dispose
 */
export function addScene(el, update) {
  /** @type {Scene} */
  const s = { el, top: 0, height: 0, p: -1, live: true, update };
  scenes.add(s);
  dirty = true;
  return () => scenes.delete(s);
}

/** All scenes, for the sky director that needs section geometry. */
export function eachScene(fn) {
  scenes.forEach(fn);
}

export function invalidateScenes() {
  dirty = true;
}

export function pauseScenes(value) {
  paused = value;
  if (!value) {
    // Coming back from a room: re-measure and re-deliver every scene once so
    // the sky and the stage pick up exactly where the page is.
    dirty = true;
    scenes.forEach((s) => {
      s.p = -1;
      s.live = true;
    });
  }
}

function measure() {
  const sy = window.scrollY;
  scenes.forEach((s) => {
    const r = s.el.getBoundingClientRect();
    s.top = r.top + sy;
    s.height = r.height;
    s.live = true;
  });
  dirty = false;
}

/** Pass progress of a measured scene for a given scroll position. */
export function passProgress(s, y = scroll.y) {
  const start = s.top - scroll.vh;
  return clamp((y - start) / (s.height + scroll.vh));
}

export function initScenes() {
  onViewportChange(() => {
    dirty = true;
  });
  if (document.fonts) document.fonts.ready.then(() => (dirty = true));

  addTick(() => {
    if (paused || scenes.size === 0) return;
    if (dirty) measure();
    const y = scroll.y;
    const vh = scroll.vh;
    scenes.forEach((s) => {
      const visible = y + vh > s.top && y < s.top + s.height;
      // Off-screen scenes get one last update (clamped to 0 or 1) so they
      // settle into their end state, then sleep until they come back.
      if (!visible && !s.live) return;
      s.live = visible;
      const p = passProgress(s, y);
      if (p !== s.p) {
        s.p = p;
        s.update(p, s);
      }
    });
  }, 0);
}
