import { PAGES } from '../app/pages.js';
import { href, linkHandler } from '../app/router.js';
import { REPO } from '../app/site.js';

/**
 * The site's small print as a row of links: the document pages and the
 * source. Used at the foot of the journey and of every page.
 */
export function SiteLinks({ current, class: cls = '' }) {
  return (
    <nav class={`sitelinks ${cls}`} aria-label="Về Blooom">
      <ul role="list">
        {PAGES.map((p) => (
          <li key={p.id}>
            <a
              href={href(p.id)}
              onClick={linkHandler(p.id)}
              aria-current={current === p.id ? 'page' : undefined}
            >
              {p.nav}
            </a>
          </li>
        ))}
        <li>
          <a href={REPO} rel="noopener">
            Mã nguồn
          </a>
        </li>
      </ul>
    </nav>
  );
}
