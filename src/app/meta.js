/**
 * What every address on the site says about itself: title, description and
 * share picture. One source for two readers:
 *
 * - the build (vite.config.js) writes a copy of index.html per route with
 *   this head, plus sitemap.xml, so a link pasted into Zalo, Facebook or a
 *   newsroom chat previews the right tool even though the site is a
 *   single-page app;
 * - the browser (applyMeta) keeps the live head in step while someone moves
 *   between rooms and pages.
 *
 * Plain data and string work only, no DOM at module scope.
 */
import { INSTRUMENTS } from './instruments.js';
import { PAGES, NOT_FOUND } from './pages.js';

/** The canonical home of the site. Builds may override it with SITE_URL. */
export const DEFAULT_SITE_URL = 'https://blooom-project.vercel.app/';

export const REPO_URL = 'https://github.com/gmtigrisva123/Blooom-Project';

export const HOME_META = {
  path: '',
  title: 'Blooom — Cho một ngày dễ thở hơn',
  description:
    'Sáu công cụ nhỏ cho đời sống hôm nay: giờ nào không khí sạch để ra ngoài, giá thật của món đồ tính bằng giờ làm, một phút thở để bình tĩnh, số ngày còn lại bên bố mẹ, gỡ rối suy nghĩ trước khi ngủ và giờ ngủ hợp lý. Miễn phí, không tài khoản.',
  share:
    'Không khí, tiền bạc, hơi thở, gia đình, suy nghĩ và giấc ngủ: sáu công cụ nhỏ dọc một ngày.',
  image: 'og-image.png',
  imageAlt: 'Blooom — bầu trời lúc bình minh trên biển và sáu công cụ'
};

const roomMeta = (it) => ({
  path: it.id,
  title: `${it.title}: ${lowerFirst(it.ask)} — Blooom`,
  description: it.description,
  share: it.tagline,
  image: `og/${it.id}.jpg`,
  imageAlt: `${it.title} — ${it.ask}`,
  kind: 'room'
});

const pageMeta = (p) => ({
  path: p.id,
  title: p.meta.title,
  description: p.meta.description,
  share: p.meta.description,
  image: `og/${p.id}.jpg`,
  imageAlt: p.meta.title,
  kind: 'page'
});

/** Every indexable route, home first, in the order a sitemap lists them. */
export const ROUTES = [HOME_META, ...INSTRUMENTS.map(roomMeta), ...PAGES.map(pageMeta)];

export const NOT_FOUND_META = {
  ...pageMeta(NOT_FOUND),
  path: '404',
  image: HOME_META.image,
  imageAlt: HOME_META.imageAlt,
  noindex: true
};

export function metaFor(id) {
  if (!id) return HOME_META;
  if (id === '404') return NOT_FOUND_META;
  return ROUTES.find((r) => r.path === id) ?? NOT_FOUND_META;
}

function lowerFirst(text) {
  // "Giờ nào không khí sạch?" reads as one sentence after the tool's name.
  return text.charAt(0).toLocaleLowerCase('vi') + text.slice(1);
}

/**
 * Keep the live document head in step with the route, so a bookmark, a
 * share sheet or a reader extension sees what is actually on screen.
 */
export function applyMeta(id) {
  if (typeof document === 'undefined') return;
  const meta = metaFor(id);
  document.title = meta.title;
  const set = (selector, attr, value) => {
    const el = document.head.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  };
  set('meta[name="description"]', 'content', meta.description);
  // The build writes the site root on the canonical link (data-root).
  const canonical = document.head.querySelector('link[rel="canonical"][data-root]');
  if (canonical) canonical.href = canonical.dataset.root + (meta.noindex ? '' : meta.path);
}
