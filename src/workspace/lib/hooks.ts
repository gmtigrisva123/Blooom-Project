import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

/** A ref as `useRef<T>(null)` hands it out. */
export type ElementRef<T extends HTMLElement = HTMLElement> = { current: T | null };

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const prefersReducedMotion = () => reduceMotion.matches;

/** True when focus is somewhere text is being typed. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable;
}

/** A window-level keyboard handler that lives as long as the component. */
export function useKey(handler: (event: KeyboardEvent) => void, enabled = true): void {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    if (!enabled) return undefined;
    const on = (event: KeyboardEvent) => latest.current(event);
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [enabled]);
}

export function useMedia(query: string): boolean {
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

/** The current time, refreshed every `ms` (for "3 phút trước" and greetings). */
export function useNow(ms = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Grow a textarea to fit what is in it. */
export function useAutoGrow(ref: ElementRef<HTMLTextAreaElement>, value: string): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [ref, value]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // Width changes (split pane dragged, window resized) re-wrap the text.
    const observer = new ResizeObserver(() => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
}

/** Keep Tab inside a layer, close it on Escape, and give focus back after. */
export function useLayer(
  ref: ElementRef,
  onClose: () => void,
  options: { initialFocus?: string } = {}
): void {
  const close = useRef(onClose);
  close.current = onClose;
  // A layout effect: focus moves in before the layer is painted, so keys
  // typed right after opening it (⌘K, then a word) are never lost.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      [
        ...el.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex="0"]'
        )
      ].filter((node) => node.offsetParent !== null);
    const first =
      (options.initialFocus && el.querySelector<HTMLElement>(options.initialFocus)) ||
      focusables()[0] ||
      el;
    first.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const head = items[0]!;
      const tail = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault();
        head.focus();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      // Hand focus back to where it came from — unless another layer has
      // already taken it (a menu item that opens a drawer, for instance).
      const now = document.activeElement;
      const orphaned = !now || now === document.body || el.contains(now);
      if (orphaned && previous?.isConnected) previous.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);
}

/**
 * Text that arrives in bursts, shown at a steady pace. The stream may hand
 * over forty characters at once and then nothing for a second; revealing a
 * few characters per frame turns that into an even hand writing. When the
 * target shrinks or changes course (a restarted stream) the display snaps.
 */
export function useSmoothText(target: string, active: boolean): string {
  const [shown, setShown] = useState(active ? '' : target);
  const state = useRef({ shown: active ? '' : target, target });
  state.current.target = target;

  useEffect(() => {
    if (!active || prefersReducedMotion()) {
      state.current.shown = target;
      setShown(target);
      return undefined;
    }
    let frame = 0;
    const step = () => {
      const s = state.current;
      if (!s.target.startsWith(s.shown)) {
        s.shown = s.target.slice(0, commonPrefix(s.shown, s.target));
      }
      const behind = s.target.length - s.shown.length;
      if (behind > 0) {
        // Catch up faster the further behind we are, never slower than 1/frame.
        const take = Math.max(1, Math.ceil(behind / 14));
        s.shown = s.target.slice(0, s.shown.length + take);
        setShown(s.shown);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [active, target]);

  return active ? shown : target;
}

function commonPrefix(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a[i] === b[i]) i++;
  return i;
}

/** A number that counts to its new value instead of jumping. */
export function useCountUp(target: number, ms = 700): number {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (prefersReducedMotion() || from.current === target) {
      from.current = target;
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    const origin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - t) ** 3;
      const current = Math.round(origin + (target - origin) * eased);
      from.current = current;
      setValue(current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);
  return value;
}
