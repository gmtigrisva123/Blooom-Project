import { useEffect, useRef, useState } from 'preact/hooks';
import { pageById, PAGES } from './pages.js';
import { href, linkHandler } from './router.js';
import { useReveal, useDialog } from './overlay.js';
import { applyMeta } from './meta.js';
import { longDate } from './site.js';
import { sky } from '../gl/stage.js';
import { toneAt } from '../gl/look.js';
import { Icon } from '../ui/Icon.jsx';
import { Logo } from '../ui/Logo.jsx';
import { SiteLinks } from '../ui/SiteLinks.jsx';

/** Each page is its own chunk: nobody reading the journey pays for the fine print. */
const LOADERS = {
  'gioi-thieu': () => import('../pages/About.jsx'),
  'bao-chi': () => import('../pages/Press.jsx'),
  'quyen-rieng-tu': () => import('../pages/Privacy.jsx'),
  'dieu-khoan': () => import('../pages/Terms.jsx'),
  404: () => import('../pages/NotFound.jsx')
};

const warm = new Set();
export function prefetchPage(id) {
  if (warm.has(id) || !LOADERS[id]) return;
  warm.add(id);
  LOADERS[id]().catch(() => warm.delete(id));
}

/**
 * The frame the document pages open in. Same layer, reveal and dialog
 * behaviour as an instrument room, laid out for reading: a calm sky behind,
 * a measure of about seventy characters, and the other pages one tap away.
 */
export function PageShell({ id, closing, initial, onClosed, onClose }) {
  const page = pageById(id);
  const ref = useRef(null);
  const [Body, setBody] = useState(null);
  const [failed, setFailed] = useState(false);
  const tone = toneAt(page.sky);

  useEffect(() => {
    let alive = true;
    setBody(null);
    setFailed(false);
    LOADERS[id]()
      .then((m) => alive && setBody(() => m.default))
      .catch(() => alive && setFailed(true));
    // Moving between pages starts the new one at its top.
    ref.current?.querySelector('.room__scroll')?.scrollTo(0, 0);
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    sky.rates.hour = 1.3;
    sky.setOrbColors(page.core, page.accent);
    sky.set({
      hour: page.sky,
      orb: 0,
      rings: 0,
      haze: 0,
      cloud: 0.7,
      pointer: 0.4,
      bodyShift: 1,
      horizon: 0.12
    });
    if (initial) sky.snap();
    applyMeta(id);
    const t = setTimeout(() => sky.resetRates(), 2400);
    return () => clearTimeout(t);
  }, [id, page, initial]);

  useReveal(ref, closing, onClosed);
  useDialog(ref, { key: id, closing, onClose });

  const isDoc = id !== '404';

  return (
    <div
      ref={ref}
      class={`room page page--${id} tone-${tone} ${closing ? 'is-closing' : ''}`}
      style={{ '--accent': page.accent, '--core': page.core }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-title"
    >
      <div class="room__veil" aria-hidden="true" />
      <div class="room__scroll" data-scroll-native>
        <header class="room__bar">
          <button type="button" class="room__back glass" onClick={onClose}>
            <Icon name="arrowLeft" size={18} />
            <span>Về trang chủ</span>
          </button>
          {isDoc && (
            <nav class="page__tabs glass" aria-label="Các trang về Blooom">
              {PAGES.map((p) => (
                <a
                  key={p.id}
                  href={href(p.id)}
                  aria-current={p.id === id ? 'page' : undefined}
                  onClick={(e) => {
                    if (p.id === id) {
                      e.preventDefault();
                      return;
                    }
                    linkHandler(p.id)(e);
                  }}
                  onPointerEnter={() => prefetchPage(p.id)}
                >
                  {p.nav}
                </a>
              ))}
            </nav>
          )}
        </header>

        <div class="room__head page__head" key={id}>
          <p class="room__problem">{page.kicker}</p>
          <h1 class="room__title page__title" id="room-title" tabIndex={-1}>
            {page.title}
          </h1>
          <p class="room__tagline">{page.lead}</p>
          {page.updated && (
            <p class="page__updated">
              <Icon name="clock" size={16} />
              <span>
                Có hiệu lực từ <time dateTime={page.updated}>{longDate(page.updated)}</time>
              </span>
            </p>
          )}
        </div>

        <div class="page__body" key={`b-${id}`}>
          {failed ? (
            <div class="room__error glass">
              <p>Không tải được trang này. Có thể mạng vừa chập chờn.</p>
              <button type="button" class="btn btn--primary" onClick={() => location.reload()}>
                <Icon name="refresh" size={18} />
                <span class="btn__label">Tải lại trang</span>
              </button>
            </div>
          ) : Body ? (
            <Body page={page} />
          ) : (
            <div class="room__loading" aria-live="polite">
              <span class="room__spinner" aria-hidden="true" />
              <span class="sr-only">Đang mở {page.title}</span>
            </div>
          )}
        </div>

        <footer class="page__foot">
          <Logo class="page__foot-logo" />
          <SiteLinks current={id} />
          <p class="page__foot-small">© 2026 Viet Anh Ho · Mã nguồn mở theo giấy phép MIT</p>
        </footer>
      </div>
    </div>
  );
}
