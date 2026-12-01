/**
 * Routing for the workspace: real paths under the site's base, so every
 * screen can be linked to, reloaded, and reached with the back button.
 */
import { signal } from '@preact/signals';
import { BASE } from './api';

export type Route =
  | { name: 'login' }
  | { name: 'signup' }
  | { name: 'forgot' }
  | { name: 'reset' }
  | { name: 'home' }
  | { name: 'records' }
  | { name: 'record'; id: string }
  | { name: 'tasks' }
  | { name: 'not-found' };

export const paths = {
  login: 'dang-nhap',
  signup: 'dang-ky',
  forgot: 'quen-mat-khau',
  reset: 'dat-lai-mat-khau',
  home: 'app',
  records: 'app/ghi-chep',
  record: (id: string) => `app/ghi-chep/${id}`,
  tasks: 'app/viec-can-lam'
};

export function parse(pathname: string): Route {
  const rest = (pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname)
    .replace(/^\/+|\/+$/g, '')
    .split('/');
  if (rest[0] === paths.login) return { name: 'login' };
  if (rest[0] === paths.signup) return { name: 'signup' };
  if (rest[0] === paths.forgot) return { name: 'forgot' };
  if (rest[0] === paths.reset) return { name: 'reset' };
  if (rest[0] !== 'app') return { name: 'not-found' };
  if (rest.length === 1) return { name: 'home' };
  if (rest[1] === 'ghi-chep') {
    if (rest.length === 2) return { name: 'records' };
    if (rest.length === 3 && rest[2]) return { name: 'record', id: rest[2] };
  }
  if (rest[1] === 'viec-can-lam' && rest.length === 2) return { name: 'tasks' };
  return { name: 'not-found' };
}

export const route = signal<Route>(parse(location.pathname));
export const search = signal<URLSearchParams>(new URLSearchParams(location.search));

export const href = (path: string) => BASE + path.replace(/^\/+/, '');

function sync(): void {
  route.value = parse(location.pathname);
  search.value = new URLSearchParams(location.search);
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  const url = href(path);
  if (url !== location.pathname + location.search) {
    if (options.replace) history.replaceState(null, '', url);
    else history.pushState(null, '', url);
  }
  sync();
}

addEventListener('popstate', sync);

/** Props for an in-app link: a real href, with plain clicks handled in place. */
export function link(path: string) {
  return {
    href: href(path),
    onClick: (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      navigate(path);
    }
  };
}

/** Where to send someone after signing in: only ever back into the app. */
export function nextAfterAuth(): string {
  const next = search.value.get('next');
  const appRoot = href(paths.home);
  if (next && next.startsWith(appRoot) && !next.startsWith('//'))
    return next.slice(BASE.length);
  return paths.home;
}
