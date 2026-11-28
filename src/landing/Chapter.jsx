import { useRef } from 'preact/hooks';
import { useScene } from '../lib/hooks.js';
import { steerSky, pinWindow, journey } from './director.js';
import { seg, ease, clamp } from '../engine/math.js';
import { motion } from '../engine/motion.js';
import { toneAt } from '../gl/palette.js';
import { scroll } from '../engine/scroll.js';
import { href, linkHandler } from '../app/router.js';
import { Icon } from '../ui/Icon.jsx';

/**
 * One stop of the day: a tall section whose stage pins while the reader
 * scrolls through it. The copy rises in and drifts away on scroll, the
 * section's objects run their own choreography, and the sky is steered to
 * the right hour.
 *
 * `choreo(l, ctx)` receives local progress l (0 → 1 across the pinned
 * window, below 0 while entering, above 1 while leaving).
 */
export function Chapter({
  inst,
  index,
  side = 'left',
  hours,
  program,
  kicker,
  title,
  body,
  fact,
  cta,
  children,
  choreo
}) {
  const ref = useRef(null);
  const objects = useRef(null);
  const tone = useRef('');

  useScene(ref, (p, s) => {
    steerSky(s, hours, program);
    const el = ref.current;

    // Ink follows the sky this section paints behind its own copy.
    if (journey.owns) {
      const c = clamp((scroll.y + scroll.vh * 0.5 - s.top) / s.height);
      const t = toneAt(hours[0] + (hours[1] - hours[0]) * c);
      if (t !== tone.current) {
        tone.current = t;
        el.classList.toggle('tone-light', t === 'light');
        el.classList.toggle('tone-dark', t === 'dark');
      }
    }

    const [lo, hi] = pinWindow(s);
    const span = hi - lo;
    const l = (p - lo) / span;
    if (motion.reduced) {
      el.style.setProperty('--enter', '1');
      el.style.setProperty('--exit', '0');
      choreo?.(0.5, { el: objects.current, s, p });
      return;
    }
    const enter = seg(l, -0.22, 0.14, ease.outCubic);
    const exit = seg(l, 0.84, 1.12, ease.inCubic);
    el.style.setProperty('--enter', enter.toFixed(4));
    el.style.setProperty('--exit', exit.toFixed(4));
    choreo?.(clamp(l, -0.6, 1.6), { el: objects.current, s, p });
  });

  const initialTone = toneAt((hours[0] + hours[1]) / 2);

  return (
    <section
      ref={ref}
      id={`ch-${inst.id}`}
      class={`ch ch--${side} ch--${inst.id} tone-${initialTone}`}
      style={{ '--accent': inst.accent, '--core': inst.core }}
      aria-labelledby={`ch-${inst.id}-title`}
    >
      <div class="ch__stage">
        <div class="ch__objects" ref={objects} aria-hidden="true">
          {children}
        </div>
        <div class="ch__copy">
          <p class="ch__meta" style={{ '--i': 0 }}>
            <span class="ch__num">0{index}</span>
            <span class="ch__rule" />
            <span class="ch__time">{inst.time}</span>
          </p>
          <p class="ch__kicker" style={{ '--i': 1 }}>
            {kicker}
          </p>
          <h2 class="ch__title" id={`ch-${inst.id}-title`} style={{ '--i': 2 }}>
            {title}
          </h2>
          <p class="ch__body" style={{ '--i': 3 }}>
            {body}
          </p>
          {fact && (
            <p class="ch__fact" style={{ '--i': 4 }}>
              {fact}
            </p>
          )}
          <p class="ch__cta" style={{ '--i': 5 }}>
            <a
              class="btn btn--primary btn--lg"
              href={href(inst.id)}
              onClick={linkHandler(inst.id)}
            >
              <span class="btn__label">{cta}</span>
              <Icon name="arrowRight" size={18} class="btn__trail" />
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
