/**
 * One requestAnimationFrame loop for the whole site.
 *
 * Smooth scrolling, scroll scenes, particles and the WebGL sky all subscribe
 * here with a priority (lower runs first) so that every frame reads the scroll
 * position once, lays out once and draws once, in that order. Separate rAF
 * loops would interleave reads and writes and cost a frame of latency.
 */

const subscribers = [];
let rafId = 0;
let last = 0;
let elapsed = 0;

/**
 * @param {(dt: number, time: number) => void} fn  dt in seconds, time in seconds
 * @param {number} [priority]
 * @returns {() => void} unsubscribe
 */
export function addTick(fn, priority = 0) {
  const entry = { fn, priority };
  let i = subscribers.length;
  while (i > 0 && subscribers[i - 1].priority > priority) i--;
  subscribers.splice(i, 0, entry);
  start();
  return () => {
    const at = subscribers.indexOf(entry);
    if (at !== -1) subscribers.splice(at, 1);
  };
}

function frame(now) {
  // A hidden tab or a long task can stall for seconds; never feed that into
  // physics in one step.
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  elapsed += dt;
  for (let i = 0; i < subscribers.length; i++) subscribers[i].fn(dt, elapsed);
  rafId = requestAnimationFrame(frame);
}

function start() {
  if (rafId) return;
  last = 0;
  rafId = requestAnimationFrame(frame);
}

export const clock = {
  get time() {
    return elapsed;
  }
};

if (typeof document !== 'undefined') {
  // rAF already stops in background tabs; this only resets the frame delta so
  // the first frame back does not jump.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = 0;
  });
}
