import './pages.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import { href, linkHandler } from '../app/router.js';
import { CONTACT_EMAIL, ISSUES_URL } from '../app/site.js';

/**
 * The few pieces every document page is built from: a reading column with
 * an optional table of contents, numbered sections, and links that stay
 * inside the app.
 */

/** A link to another route of the site, opened in place. */
export function To({ path, children, class: cls }) {
  return (
    <a class={cls} href={href(path)} onClick={linkHandler(path)}>
      {children}
    </a>
  );
}

/** An outside link. */
export function Out({ href: url, children }) {
  return (
    <a href={url} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

/** How to reach the people behind this copy of Blooom. */
export function Contact({ subject }) {
  if (CONTACT_EMAIL) {
    const mail = `mailto:${CONTACT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
    return <a href={mail}>{CONTACT_EMAIL}</a>;
  }
  return <Out href={ISSUES_URL}>trang góp ý của dự án trên GitHub</Out>;
}

/**
 * The reading layout: contents down the side on a wide screen (with the
 * section in view lit), a single column on a phone.
 */
export function DocLayout({ sections, children, label = 'Mục lục' }) {
  const ref = useRef(null);
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const root = ref.current?.closest('.room__scroll');
    const nodes = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!root || !nodes.length || typeof IntersectionObserver === 'undefined') return undefined;
    const seen = new Map();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = nodes.find((n) => seen.get(n.id));
        if (first) setActive(first.id);
      },
      { root, rootMargin: '-20% 0px -55% 0px' }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [sections]);

  const jump = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el?.querySelector('h2')?.focus({ preventScroll: true });
  };

  // On a phone the contents fold away behind one line; wide screens keep
  // them open down the side.
  const [wide] = useState(() => matchMedia('(min-width: 961px)').matches);

  return (
    <div class="doc" ref={ref}>
      <details class="doc__toc" open={wide}>
        <summary class="doc__toc-label">
          {label} · {sections.length} mục
        </summary>
        <nav aria-label={label}>
          <ol role="list">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  class={active === s.id ? 'is-active' : ''}
                  aria-current={active === s.id ? 'location' : undefined}
                  onClick={(e) => jump(e, s.id)}
                >
                  <span class="doc__toc-n">{String(i + 1).padStart(2, '0')}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
      <div class="doc__main">{children}</div>
    </div>
  );
}

/** One numbered section of a document. */
export function Section({ id, n, title, children }) {
  return (
    <section class="doc__sec" id={id} aria-labelledby={`${id}-h`}>
      <h2 class="doc__h" id={`${id}-h`} tabIndex={-1}>
        {n != null && <span class="doc__n">{String(n).padStart(2, '0')}</span>}
        {title}
      </h2>
      <div class="prose">{children}</div>
    </section>
  );
}
