import { useEffect, useLayoutEffect, useRef, useState, useId } from 'preact/hooks';
import { Icon } from './Icon.jsx';
import {
  formatVnd,
  formatVndShort,
  parseVnd,
  formatClock,
  parseClock
} from '../logic/format.js';

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  children,
  class: cls = '',
  ...rest
}) {
  return (
    <button type="button" class={`btn btn--${variant} btn--${size} ${cls}`} {...rest}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children != null && <span class="btn__label">{children}</span>}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} class="btn__trail" />}
    </button>
  );
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  children,
  class: cls = '',
  ...rest
}) {
  return (
    <a class={`btn btn--${variant} btn--${size} ${cls}`} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      <span class="btn__label">{children}</span>
      {iconRight && <Icon name={iconRight} size={18} class="btn__trail" />}
    </a>
  );
}

/**
 * A row of mutually exclusive choices (radio group semantics, arrow keys)
 * with a pill that glides to the selected option.
 */
export function Segmented({
  label,
  ariaLabel,
  options,
  value,
  onChange,
  size = 'md',
  wrap = false
}) {
  const ref = useRef(null);
  const id = useId();
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  useLayoutEffect(() => {
    const root = ref.current;
    const btn = root?.querySelectorAll('[role="radio"]')[index];
    if (!btn) return;
    root.style.setProperty('--pill-x', `${btn.offsetLeft}px`);
    root.style.setProperty('--pill-y', `${btn.offsetTop}px`);
    root.style.setProperty('--pill-w', `${btn.offsetWidth}px`);
    root.style.setProperty('--pill-h', `${btn.offsetHeight}px`);
  });

  const onKey = (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = options[(index + dir + options.length) % options.length];
    onChange(next.value);
    requestAnimationFrame(() =>
      ref.current?.querySelectorAll('[role="radio"]')[options.indexOf(next)]?.focus()
    );
  };

  return (
    <div class="field">
      {label && (
        <span class="field__label" id={`${id}-l`}>
          {label}
        </span>
      )}
      <div
        ref={ref}
        class={`seg seg--${size} ${wrap ? 'seg--wrap' : ''}`}
        role="radiogroup"
        aria-labelledby={label ? `${id}-l` : undefined}
        aria-label={label ? undefined : ariaLabel}
      >
        <span class="seg__pill" aria-hidden="true" />
        {options.map((o, i) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={i === index}
            tabIndex={i === index ? 0 : -1}
            class="seg__opt"
            onClick={() => onChange(o.value)}
            onKeyDown={onKey}
            title={o.hint}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Number with − / + buttons; typing works too. */
export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1, unit, hint }) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const clampV = (v) => Math.min(max, Math.max(min, v));
  const commit = () => {
    const v = parseFloat(draft.replace(',', '.'));
    if (Number.isFinite(v)) onChange(clampV(Math.round(v / step) * step));
    else setDraft(String(value));
  };
  return (
    <div class="field">
      <label class="field__label" htmlFor={id}>
        {label}
      </label>
      <div class="stepper">
        <button
          type="button"
          class="stepper__btn"
          aria-label={`Giảm ${label}`}
          onClick={() => onChange(clampV(+(value - step).toFixed(2)))}
          disabled={value <= min}
        >
          <Icon name="minus" size={16} />
        </button>
        <input
          id={id}
          class="stepper__input"
          inputMode="decimal"
          value={draft}
          onInput={(e) => setDraft(e.currentTarget.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        {unit && <span class="stepper__unit">{unit}</span>}
        <button
          type="button"
          class="stepper__btn"
          aria-label={`Tăng ${label}`}
          onClick={() => onChange(clampV(+(value + step).toFixed(2)))}
          disabled={value >= max}
        >
          <Icon name="plus" size={16} />
        </button>
      </div>
      {hint && <span class="field__hint">{hint}</span>}
    </div>
  );
}

/** Money input that understands "45k", "1,2tr", "1.200.000". */
export function MoneyField({ label, value, onChange, hint, placeholder = 'VD: 12tr, 45k' }) {
  const id = useId();
  const [draft, setDraft] = useState(value ? formatVnd(value).replace(' ₫', '') : '');
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setDraft(value ? formatVnd(value).replace(' ₫', '') : '');
  }, [value, focused]);
  const parsed = parseVnd(draft);
  const commit = () => {
    setFocused(false);
    if (Number.isFinite(parsed)) onChange(parsed);
  };
  return (
    <div class="field">
      <label class="field__label" htmlFor={id}>
        {label}
      </label>
      <div class="money">
        <input
          id={id}
          class="money__input"
          inputMode="text"
          autoComplete="off"
          placeholder={placeholder}
          value={draft}
          onFocus={() => setFocused(true)}
          onInput={(e) => {
            setDraft(e.currentTarget.value);
            const v = parseVnd(e.currentTarget.value);
            if (Number.isFinite(v)) onChange(v);
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <span class="money__unit">₫</span>
      </div>
      <span class="field__hint" aria-live="polite">
        {draft && !Number.isFinite(parsed)
          ? 'Chưa đọc được số này — thử "45k", "1,2tr" hoặc "1.200.000"'
          : Number.isFinite(parsed) && parsed >= 1000
            ? `= ${formatVndShort(parsed)}`
            : hint}
      </span>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      class="toggle"
      onClick={() => onChange(!checked)}
    >
      <span class="toggle__track" aria-hidden="true">
        <span class="toggle__thumb" />
      </span>
      <span class="toggle__text">
        <span class="toggle__label">{label}</span>
        {hint && <span class="toggle__hint">{hint}</span>}
      </span>
    </button>
  );
}

/** Clock time as hours (6.5 = 06:30) in and out. */
export function TimeField({ label, value, onChange, hint }) {
  const id = useId();
  return (
    <div class="field">
      <label class="field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="time"
        class="time-input"
        value={formatClock(value)}
        onInput={(e) => {
          const v = parseClock(e.currentTarget.value);
          if (Number.isFinite(v)) onChange(v);
        }}
      />
      {hint && <span class="field__hint">{hint}</span>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onInput,
  placeholder,
  maxLength = 80,
  hint,
  ...rest
}) {
  const id = useId();
  return (
    <div class="field">
      <label class="field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        class="text-input"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onInput={(e) => onInput(e.currentTarget.value)}
        {...rest}
      />
      {hint && <span class="field__hint">{hint}</span>}
    </div>
  );
}

export function Chip({ children, active, onClick, icon, ...rest }) {
  return (
    <button
      type="button"
      class={`chip ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
      {...rest}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  );
}
