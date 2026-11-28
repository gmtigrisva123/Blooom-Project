import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { load, save } from './storage.js';
import { addScene } from '../engine/scenes.js';
import { addTick } from '../engine/ticker.js';

/** useState that survives reloads (localStorage, written after a short pause). */
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    const stored = load(key, undefined);
    if (stored === undefined) return typeof initial === 'function' ? initial() : initial;
    if (initial && typeof initial === 'object' && !Array.isArray(initial)) {
      return { ...initial, ...stored };
    }
    return stored;
  });
  const timer = useRef(0);
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(key, value), 250);
    return () => clearTimeout(timer.current);
  }, [key, value]);
  // Flush on unload so the last keystroke is never lost.
  useEffect(() => {
    const flush = () => save(key, value);
    addEventListener('pagehide', flush);
    return () => removeEventListener('pagehide', flush);
  }, [key, value]);
  return [value, setValue];
}

/** Patch-style setter for object state: set({ field: value }). */
export function usePatch(setter) {
  return useCallback((patch) => setter((s) => ({ ...s, ...patch })), [setter]);
}

/** The current time, refreshed every `ms`. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function useMedia(query) {
  const [match, setMatch] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    on();
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/**
 * Bind a scroll scene to a ref. `update` receives pass progress (0..1) and
 * the measured scene; it should write styles directly, never set state.
 */
export function useScene(ref, update) {
  const fn = useRef(update);
  fn.current = update;
  useEffect(() => {
    if (!ref.current) return undefined;
    return addScene(ref.current, (p, s) => fn.current(p, s));
  }, [ref]);
}

/** Run a callback on every frame while mounted. */
export function useFrame(callback, priority = 50) {
  const fn = useRef(callback);
  fn.current = callback;
  useEffect(() => addTick((dt, t) => fn.current(dt, t), priority), [priority]);
}

/** Become true once the element has been on screen (for one-shot reveals). */
export function useSeen(ref, rootMargin = '0px 0px -12% 0px') {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}
