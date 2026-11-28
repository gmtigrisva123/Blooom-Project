import { useEffect, useState } from 'preact/hooks';
import { Icon } from './Icon.jsx';

const listeners = new Set();
let seq = 0;

/** Show a short confirmation ("Đã tải lịch nhắc"). */
export function toast(message, icon = 'check') {
  const item = { id: ++seq, message, icon };
  listeners.forEach((fn) => fn(item));
}

export function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (item) => {
      setItems((s) => [...s.slice(-2), item]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== item.id)), 3800);
    };
    listeners.add(on);
    return () => listeners.delete(on);
  }, []);
  return (
    <div class="toasts tone-light" role="status" aria-live="polite">
      {items.map((t) => (
        <div class="toast" key={t.id}>
          <Icon name={t.icon} size={18} />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
