/**
 * The small parts shared by every screen: popovers, the confirm dialog,
 * toasts, keyboard hints, form fields, and the tokens that stand for a kind
 * of note and for its score.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { kindOf, type KindId } from '@shared/kinds';
import { bandOf } from '@shared/score';
import { useLayer, type ElementRef } from '../lib/hooks';
import { confirmRequest, dismissToast, toasts } from '../state';
import { Icon } from './Icon';

// ---------------------------------------------------------------- popover

interface PopoverProps {
  anchor: ElementRef;
  onClose: () => void;
  /** Which edge of the anchor the panel lines up with. */
  align?: 'start' | 'end';
  side?: 'bottom' | 'top' | 'right';
  label: string;
  class?: string;
  children: ComponentChildren;
}

export function Popover({
  anchor,
  onClose,
  align = 'start',
  side = 'bottom',
  label,
  class: cls = '',
  children
}: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<Record<string, string>>({ visibility: 'hidden' });
  useLayer(ref, onClose);

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      const p = ref.current?.getBoundingClientRect();
      if (!a || !p) return;
      const gap = 6;
      const margin = 8;
      let top: number;
      let left: number;
      let origin: string;
      if (side === 'right') {
        left = a.right + gap;
        top = a.bottom - p.height;
        origin = 'bottom left';
      } else {
        left = align === 'end' ? a.right - p.width : a.left;
        const below = a.bottom + gap;
        const fitsBelow = below + p.height <= innerHeight - margin;
        const wantTop = side === 'top' || !fitsBelow;
        top = wantTop ? a.top - gap - p.height : below;
        origin = `${wantTop ? 'bottom' : 'top'} ${align === 'end' ? 'right' : 'left'}`;
      }
      left = Math.max(margin, Math.min(left, innerWidth - p.width - margin));
      top = Math.max(margin, Math.min(top, innerHeight - p.height - margin));
      setStyle({ top: `${top}px`, left: `${left}px`, '--pop-origin': origin });
    };
    place();
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    return () => {
      removeEventListener('resize', place);
      removeEventListener('scroll', place, true);
    };
  }, [anchor, align, side]);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target) || anchor.current?.contains(target)) return;
      onClose();
    };
    addEventListener('pointerdown', onPointer, true);
    return () => removeEventListener('pointerdown', onPointer, true);
  }, [anchor, onClose]);

  return (
    <div
      ref={ref}
      class={`pop ${cls}`}
      style={style}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- scrim

/**
 * The dimmed backdrop behind a layer. Clicking it closes the layer; it stays
 * out of the tab order because Escape already does that from the keyboard.
 */
export function Scrim({ onClose, class: cls = '' }: { onClose: () => void; class?: string }) {
  return (
    <button
      type="button"
      class={`overlay ${cls}`}
      tabIndex={-1}
      aria-label="Đóng"
      onClick={onClose}
    />
  );
}

// ---------------------------------------------------------------- confirm

/** Renders whatever `confirm()` in state.ts is currently asking. */
export function ConfirmHost() {
  const request = confirmRequest.value;
  const ref = useRef<HTMLDivElement>(null);
  if (!request) return null;
  return <ConfirmDialog key={request.title} request={request} innerRef={ref} />;
}

function ConfirmDialog({
  request,
  innerRef
}: {
  request: NonNullable<typeof confirmRequest.value>;
  innerRef: ElementRef<HTMLDivElement>;
}) {
  useLayer(innerRef, () => request.resolve(false), { initialFocus: '[data-autofocus]' });
  return (
    <>
      <Scrim onClose={() => request.resolve(false)} />
      <div
        ref={innerRef}
        class="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        tabIndex={-1}
      >
        <h2 class="dialog__title" id="confirm-title">
          {request.title}
        </h2>
        <p class="dialog__body" id="confirm-body">
          {request.body}
        </p>
        <div class="dialog__actions">
          <button
            type="button"
            class="btn btn--ghost"
            data-autofocus
            onClick={() => request.resolve(false)}
          >
            Thôi, giữ lại
          </button>
          <button
            type="button"
            class={`btn ${request.danger ? 'btn--danger' : 'btn--primary'}`}
            onClick={() => request.resolve(true)}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- toasts

export function Toaster() {
  return (
    <div class="toasts" role="status" aria-live="polite">
      {toasts.value.map((t) => (
        <div class={`toast toast--${t.tone}`} key={t.id}>
          <Icon name={t.tone === 'bad' ? 'alert' : t.tone === 'info' ? 'clock' : 'check'} />
          <span class="toast__text">{t.text}</span>
          {t.action && (
            <button
              type="button"
              class="btn btn--sm"
              onClick={() => {
                t.action?.run();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- small parts

export function Kbd({ keys }: { keys: string }) {
  return (
    <span class="kbds" aria-hidden="true">
      {keys.split(' ').map((key, i) => (
        <kbd class="kbd" key={i}>
          {key}
        </kbd>
      ))}
    </span>
  );
}

export function Field({
  label,
  error,
  hint,
  children
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ComponentChildren;
}) {
  return (
    <label class="field">
      <span class="field__label">{label}</span>
      {children}
      {error ? (
        <span class="field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span class="field__hint">{hint}</span>
      ) : null}
    </label>
  );
}

export function KindDot({ kind }: { kind: KindId }) {
  return <span class="kind-dot" data-kind={kindOf(kind).tone} aria-hidden="true" />;
}

export function KindTag({ kind }: { kind: KindId }) {
  const k = kindOf(kind);
  return (
    <span class="kind-tag" data-kind={k.tone}>
      <span class="kind-dot" aria-hidden="true" />
      {k.label}
    </span>
  );
}

/**
 * A score at list size: a small ring and the number. `null` means the note
 * has not been reviewed; `stale` that it changed since.
 */
export function ScoreChip({ score, stale = false }: { score: number | null; stale?: boolean }) {
  if (score === null) {
    return (
      <span
        class="score-chip score-chip--none"
        data-tip="Chưa nhờ nhận xét"
        data-tip-side="left"
      >
        <span class="num">—</span>
      </span>
    );
  }
  const band = bandOf(score);
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <span
      class={`score-chip ${stale ? 'is-stale' : ''}`}
      data-band={band.id}
      data-tip={
        stale ? `${band.label} · đã sửa sau lần nhận xét này` : `Độ sáng tỏ: ${band.label}`
      }
      data-tip-side="left"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle class="score-chip__track" cx="9" cy="9" r={r} fill="none" stroke-width="2" />
        <circle
          class="score-chip__arc"
          cx="9"
          cy="9"
          r={r}
          fill="none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-dasharray={`${(score / 100) * c} ${c}`}
          transform="rotate(-90 9 9)"
        />
      </svg>
      <span class="num">{score}</span>
      <span class="sr-only">
        điểm, {band.label}
        {stale ? ', đã sửa sau lần nhận xét' : ''}
      </span>
    </span>
  );
}

export function Empty({
  title,
  children,
  action
}: {
  title: string;
  children?: ComponentChildren;
  action?: ComponentChildren;
}) {
  return (
    <div class="empty">
      <div class="empty__horizon" aria-hidden="true">
        <i />
      </div>
      <h2 class="empty__title">{title}</h2>
      {children && <p class="empty__text">{children}</p>}
      {action && <div class="empty__action">{action}</div>}
    </div>
  );
}
