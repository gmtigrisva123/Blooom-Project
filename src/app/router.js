import { useEffect, useState } from 'preact/hooks';
import { byId } from './instruments.js';
import { pageById } from './pages.js';

/**
 * A router for exactly what Blooom needs: the journey at the root, one path
 * per instrument room ("/tho", "/dem-nay"...), one per document page
 * ("/bao-chi", "/quyen-rieng-tu"...) and a not-found page for anything else.
 * Real paths, so links can be shared and the back button closes a room. The
 * build writes one HTML file per route (see vite.config.js), so every host
 * serves a deep link with its own title and share picture.
 */
export const BASE = import.meta.env.BASE_URL;

const EVENT = 'blooom:navigate';

export function parse(pathname = location.pathname, search = location.search) {
  let rest = pathname.startsWith(BASE)
    ? pathname.slice(BASE.length)
    : pathname.replace(/^\//, '');
  // A route's own file ("tho.html") is the same place as its clean path.
  rest = rest
    .replace(/\/+$/, '')
    .replace(/(^|\/)index\.html$/, '')
    .replace(/\.html$/, '');
  const params = new URLSearchParams(search);
  if (!rest) return { name: 'home', id: null, params };
  if (byId(rest)) return { name: 'room', id: rest, params };
  if (rest !== '404' && pageById(rest)) return { name: 'page', id: rest, params };
  return { name: 'page', id: '404', params };
}

export const href = (path = '') => BASE + path.replace(/^\//, '');

/** Where the last navigation was triggered from, for the room's reveal. */
export const origin = { x: 0.5, y: 0.5, el: null };

export function navigate(path, { replace = false, from } = {}) {
  if (from) {
    origin.el = from.currentTarget ?? null;
    if (typeof from.clientX === 'number' && from.clientX + from.clientY > 0) {
      origin.x = from.clientX / innerWidth;
      origin.y = from.clientY / innerHeight;
    } else if (origin.el?.getBoundingClientRect) {
      const r = origin.el.getBoundingClientRect();
      origin.x = (r.left + r.width / 2) / innerWidth;
      origin.y = (r.top + r.height / 2) / innerHeight;
    }
  }
  const url = href(path);
  if (url === location.pathname + location.search) return;
  // fromApp marks entries this app pushed, so closing a room can step back
  // instead of stacking history; a replace keeps whatever the entry had.
  if (replace) history.replaceState({ fromApp: Boolean(history.state?.fromApp) }, '', url);
  else history.pushState({ fromApp: true }, '', url);
  dispatchEvent(new Event(EVENT));
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse());
  useEffect(() => {
    const update = () => setRoute(parse());
    addEventListener('popstate', update);
    addEventListener(EVENT, update);
    return () => {
      removeEventListener('popstate', update);
      removeEventListener(EVENT, update);
    };
  }, []);
  return route;
}

/** Click handler for in-app links that keeps modified clicks native. */
export function linkHandler(path) {
  return (e) => {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigate(path, { from: e });
  };
}
