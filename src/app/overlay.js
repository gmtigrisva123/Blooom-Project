import { useEffect } from 'preact/hooks';
import { origin } from './router.js';
import { motion } from '../engine/motion.js';

/**
 * Behaviour shared by every full-screen layer over the sky — the six
 * instrument rooms and the document pages.
 */

/**
 * Reveal as a circle growing from whatever was clicked; conceal by
 * shrinking back into it, then call onClosed.
 */
export function useReveal(ref, closing, onClosed) {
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
  }, [ref, closing, onClosed]);
}

/**
 * Dialog behaviour: focus the title on the way in, Escape out, Tab stays
 * inside, and focus returns to whatever opened the layer. `key` re-runs it
 * when the layer swaps its content (one room to the next).
 */
export function useDialog(ref, { key, closing, onClose }) {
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
  }, [ref, key, closing, onClose]);
}
