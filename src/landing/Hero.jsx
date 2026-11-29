import { useRef } from 'preact/hooks';
import { useScene, useNow } from '../lib/hooks.js';
import { steerSky } from './director.js';
import { clamp, lerp, ease } from '../engine/math.js';
import { scroll, scrollToY } from '../engine/scroll.js';
import { INSTRUMENTS, suggestionFor } from '../app/instruments.js';
import { href, linkHandler } from '../app/router.js';
import { prefetchRoom } from '../app/rooms.js';
import { hourOf } from '../logic/format.js';
import { goToChapter } from '../ui/Chrome.jsx';
import { Icon } from '../ui/Icon.jsx';

/** The hero opens just before sunrise and the first scroll brings the sun up. */
const DAWN = 5.82;
const SUN_UP = 6.3;

/** The six instruments as stops along the day: what the product is, at a glance. */
function DayStrip({ now }) {
  return (
    <nav class="strip" aria-label="Sáu công cụ, xếp theo giờ trong ngày">
      <ol class="strip__list" role="list">
        {INSTRUMENTS.map((it) => (
          <li key={it.id} class="strip__stop" style={{ '--accent': it.accent }}>
            <a
              class="strip__link"
              href={`#ch-${it.id}`}
              aria-current={it.id === now ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                goToChapter(it.id);
              }}
            >
              <span class="strip__time">{it.time}</span>
              <span class="strip__name">{it.title}</span>
              <span class="strip__ask">{it.ask}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Hero() {
  const ref = useRef(null);
  const now = useNow(60000);
  const suggestion = suggestionFor(hourOf(now));

  useScene(ref, (p, s) => {
    // While the hero is pinned, scrolling does one thing: it raises the sun.
    const travel = Math.max(s.height - scroll.vh, scroll.vh * 0.5);
    const k = ease.inOutSine(clamp((scroll.y - s.top) / travel));
    steerSky(s, () => ({
      hour: lerp(DAWN, SUN_UP, k),
      horizon: 0.3,
      bodyX: 0.72,
      cloud: 1
    }));
    ref.current?.style.setProperty('--rise', k.toFixed(3));
  });

  const tour = () => {
    const first = document.getElementById(`ch-${INSTRUMENTS[0].id}`);
    if (first) scrollToY(first.getBoundingClientRect().top + scroll.y);
  };

  return (
    <section ref={ref} class="hero tone-light" id="top" aria-labelledby="hero-title">
      <div class="hero__stage">
        <div class="hero__copy">
          <p class="hero__eyebrow">Miễn phí · Không cần tài khoản</p>
          <h1 class="hero__title" id="hero-title">
            Cho một ngày <em>dễ thở</em> hơn.
          </h1>
          <p class="hero__lead">
            Sáu công cụ nhỏ cho sáu chuyện thường ngày. Mở ra, dùng một phút, rồi sống tiếp.
          </p>
          <div class="hero__actions">
            <a
              class="btn btn--primary btn--lg"
              href={href(suggestion.id)}
              onClick={linkHandler(suggestion.id)}
              onPointerEnter={() => prefetchRoom(suggestion.id)}
              style={{ '--accent': suggestion.accent }}
            >
              <span class="btn__label">Dùng ngay: {suggestion.title}</span>
              <Icon name="arrowRight" size={18} class="btn__trail" />
            </a>
            <button type="button" class="btn btn--ghost btn--lg" onClick={tour}>
              <span class="btn__label">Xem cả sáu</span>
              <Icon name="arrowDown" size={18} class="btn__trail" />
            </button>
          </div>
        </div>
        <DayStrip now={suggestion.id} />
      </div>
    </section>
  );
}
