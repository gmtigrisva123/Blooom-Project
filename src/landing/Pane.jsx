import { useEffect, useId, useRef } from 'preact/hooks';
import { lightPane } from '../fx/light.js';

/**
 * The pane of glass a preview lives in: a caption that says what is being
 * shown and that the numbers are a worked example, then the preview itself.
 * Its rim highlight and cast shadow answer to the sun in the sky behind it
 * (see fx/light.js).
 */
export function Pane({ label, note = 'Ví dụ', children, class: cls = '' }) {
  const pane = useRef(null);
  const rim = useRef(null);
  const shade = useRef(null);
  useEffect(() => lightPane(pane.current, rim.current, shade.current), []);

  return (
    <div class="pane-wrap">
      <span class="pane-shade" ref={shade} aria-hidden="true" />
      <figure class={`pane glass ${cls}`} ref={pane}>
        <span class="pane__rim" aria-hidden="true">
          <i ref={rim} />
        </span>
        <figcaption class="pane__head">
          <span class="pane__label">{label}</span>
          <span class="pane__note">{note}</span>
        </figcaption>
        <div class="pane__body">{children}</div>
      </figure>
    </div>
  );
}

/**
 * Left-pad a number with figure spaces (as wide as a digit in tabular
 * figures), so a right-aligned value keeps its width and never jumps.
 */
export const figure = (n, width = 2) => String(n).padStart(width, '\u2007');

/** A labelled range input: one row of label and live value over the track. */
export function Range({ label, value, text, min, max, step = 1, onInput }) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div class="range">
      <div class="range__row">
        <label class="range__label" for={id}>
          {label}
        </label>
        <output class="range__value" for={id}>
          {text}
        </output>
      </div>
      <input
        id={id}
        class="range__input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': `${fill}%` }}
        aria-valuetext={text}
        onInput={(e) => onInput(Number(e.currentTarget.value))}
      />
    </div>
  );
}
