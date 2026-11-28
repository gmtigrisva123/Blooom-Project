import { useEffect, useRef } from 'preact/hooks';
import { createIcs } from '../logic/ics.js';
import { downloadFile } from '../lib/storage.js';
import { toast } from '../ui/toast.jsx';

/** A titled block inside a room. */
export function Panel({ title, kicker, children, class: cls = '', id, aside }) {
  return (
    <section class={`panel glass ${cls}`} aria-labelledby={id}>
      {(title || kicker) && (
        <header class="panel__head">
          {kicker && <p class="panel__kicker">{kicker}</p>}
          {title && (
            <h2 class="panel__title" id={id}>
              {title}
            </h2>
          )}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

/** Generate a calendar file and hand it to the browser. */
export function saveIcs(
  filename,
  event,
  message = 'Đã tạo lịch nhắc — mở tệp để thêm vào lịch.'
) {
  downloadFile(filename, createIcs(event), 'text/calendar;charset=utf-8');
  toast(message, 'calendar');
}

/** Cached geometry of an element inside a scrolling room, kept fresh cheaply. */
export function useRoomRect(ref) {
  const rect = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const scroller = el.closest('.room__scroll');
    const measure = () => {
      rect.current = el.getBoundingClientRect();
    };
    measure();
    scroller?.addEventListener('scroll', measure, { passive: true });
    addEventListener('resize', measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      scroller?.removeEventListener('scroll', measure);
      removeEventListener('resize', measure);
      ro.disconnect();
    };
  }, [ref]);
  return rect;
}

export async function copyText(text, message = 'Đã chép vào bộ nhớ tạm.') {
  try {
    await navigator.clipboard.writeText(text);
    toast(message, 'copy');
  } catch {
    toast('Trình duyệt không cho chép tự động — bạn bôi đen để chép nhé.', 'copy');
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10);
