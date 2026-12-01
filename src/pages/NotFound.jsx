import './pages.css';
import { INSTRUMENTS } from '../app/instruments.js';
import { href, linkHandler, navigate } from '../app/router.js';
import { prefetchRoom } from '../app/rooms.js';
import { Icon } from '../ui/Icon.jsx';

/** Deep night, and the six ways back into the day. */
export default function NotFound() {
  return (
    <div class="lost">
      <p class="lost__actions">
        <a
          class="btn btn--primary"
          href={href('')}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey) return;
            e.preventDefault();
            navigate('', { replace: true });
          }}
        >
          <span class="btn__label">Về đầu ngày</span>
          <Icon name="arrowRight" size={18} class="btn__trail" />
        </a>
      </p>
      <p class="lost__label">Hoặc mở thẳng một công cụ</p>
      <ol class="index lost__index" role="list">
        {INSTRUMENTS.map((it) => (
          <li key={it.id} style={{ '--accent': it.accent }}>
            <a
              class="index__row"
              href={href(it.id)}
              onClick={linkHandler(it.id)}
              onPointerEnter={() => prefetchRoom(it.id)}
            >
              <span class="index__time">{it.time}</span>
              <span class="index__title">{it.title}</span>
              <Icon name="arrowUpRight" size={20} class="index__go" />
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
