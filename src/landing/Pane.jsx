import { useId } from 'preact/hooks';

/**
 * The pane of glass a preview lives in: a caption that says what is being
 * shown and that the numbers are a worked example, then the preview itself.
 */
export function Pane({ label, note = 'Ví dụ', children, class: cls = '' }) {
  return (
    <figure class={`pane glass ${cls}`}>
      <figcaption class="pane__head">
        <span class="pane__label">{label}</span>
        <span class="pane__note">{note}</span>
      </figcaption>
      <div class="pane__body">{children}</div>
    </figure>
  );
}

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
