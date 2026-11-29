import { useRef } from 'preact/hooks';
import { useScene, useFrame } from '../lib/hooks.js';
import { steerSky, dwell, journey } from './director.js';
import { clamp } from '../engine/math.js';
import { motion } from '../engine/motion.js';
import { toneAt, inkFor } from '../gl/look.js';
import { skyLook } from '../gl/sky.js';
import { scroll } from '../engine/scroll.js';
import { byId } from '../app/instruments.js';
import { href, linkHandler } from '../app/router.js';
import { prefetchRoom } from '../app/rooms.js';
import { Icon } from '../ui/Icon.jsx';

/**
 * One stop of the day: a question, one line of answer, and a working preview
 * of the instrument in a pane of glass, under the sky of its hour.
 *
 * @param {object} props
 * @param {string} props.id        instrument id
 * @param {number} props.index     1..6
 * @param {'left'|'right'} props.side  which side the copy sits on (wide screens)
 * @param {number[]} props.hours   [start, a, b, end] — see dwell() in director.js
 * @param {(c: number) => object} [props.sky]  extra sky values for centre progress c
 * @param {import('preact').ComponentChildren} props.title
 * @param {string} props.line
 * @param {string} props.cta
 * @param {import('preact').FunctionComponent} props.Demo
 */
export function Chapter({ id, index, side, hours, sky, title, line, cta, Demo }) {
  const inst = byId(id);
  const ref = useRef(null);
  const pane = useRef(null);
  const tone = useRef(toneAt((hours[1] + hours[2]) / 2));
  const active = useRef(false);
  const seen = useRef(false);

  // Ink follows the picture actually on screen behind this chapter's copy:
  // haze, cloud and the hour all move it. Checked every frame while the
  // chapter holds the sky, because the sky keeps easing after a scroll stops.
  useFrame(() => {
    if (!active.current || !journey.owns) return;
    const wide = scroll.vw >= 1000;
    const behind = !wide
      ? (skyLook.backdropL + skyLook.backdropR) / 2
      : side === 'left'
        ? skyLook.backdropL
        : skyLook.backdropR;
    const t = inkFor(behind, tone.current);
    if (t === tone.current) return;
    tone.current = t;
    ref.current.classList.toggle('tone-light', t === 'light');
    ref.current.classList.toggle('tone-dark', t === 'dark');
  }, 110);

  useScene(ref, (p, s) => {
    const el = ref.current;
    const c = steerSky(s, (k) => ({ hour: dwell(k, hours), ...(sky ? sky(k) : null) }));
    active.current = c >= 0 && c < 1;

    // Reveal once, a little after the section's top edge enters.
    if (!seen.current && p > 0.16) {
      seen.current = true;
      el.classList.add('is-in');
    }
    // The pane rides a touch slower than the copy: two planes, not one page.
    if (pane.current && !motion.reduced) {
      pane.current.style.transform = `translate3d(0, ${((0.5 - clamp(c, -0.5, 1.5)) * 56).toFixed(1)}px, 0)`;
    }
  });

  return (
    <section
      ref={ref}
      id={`ch-${id}`}
      class={`ch ch--${side} tone-${tone.current}`}
      style={{ '--accent': inst.accent, '--core': inst.core }}
      aria-labelledby={`ch-${id}-title`}
    >
      <div class="ch__inner">
        <div class="ch__copy">
          <p class="ch__meta">
            <span class="ch__num">{String(index).padStart(2, '0')}</span>
            <span class="ch__rule" aria-hidden="true" />
            <span class="ch__time">{inst.time}</span>
            <span class="ch__name">{inst.title}</span>
          </p>
          <h2 class="ch__title" id={`ch-${id}-title`}>
            {title}
          </h2>
          <p class="ch__line">{line}</p>
          <p class="ch__cta">
            <a
              class="btn btn--primary btn--lg"
              href={href(id)}
              onClick={linkHandler(id)}
              onPointerEnter={() => prefetchRoom(id)}
            >
              <span class="btn__label">{cta}</span>
              <Icon name="arrowRight" size={18} class="btn__trail" />
            </a>
          </p>
        </div>
        <div class="ch__pane" ref={pane}>
          <Demo />
        </div>
      </div>
    </section>
  );
}
