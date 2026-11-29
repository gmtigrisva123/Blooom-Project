/**
 * Whether the visitor asked for less motion, kept live: switching the OS
 * setting mid-visit takes effect without a reload.
 */
const query =
  typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

const listeners = new Set();

export const motion = {
  reduced: query ? query.matches : false,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};

query?.addEventListener('change', (e) => {
  motion.reduced = e.matches;
  document.documentElement.classList.toggle('reduce-motion', e.matches);
  listeners.forEach((fn) => fn(e.matches));
});

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('reduce-motion', motion.reduced);
}

/** Coarse pointer = touch first. Smooth wheel scrolling only makes sense without it. */
export const isTouch =
  typeof matchMedia === 'function'
    ? matchMedia('(hover: none), (pointer: coarse)').matches
    : false;
