/**
 * Build-time helpers that turn the one landing page into one HTML file per
 * route, each with its own head. Social crawlers (Zalo, Facebook, X, Slack,
 * iMessage) read the head of the exact URL they were given and run no
 * JavaScript, so without this every shared link previews as the home page.
 *
 * Pure string work: vite.config.js feeds in the built index.html and the
 * route list from src/app/meta.js, and writes what comes back.
 */
import { createHash } from 'node:crypto';

export interface RouteMeta {
  /** Path below the site root, "" for home. */
  path: string;
  title: string;
  description: string;
  /** One-liner for share cards; falls back to the description. */
  share?: string;
  /** Image path below the site root, e.g. "og/tho.png". */
  image: string;
  imageAlt: string;
  kind?: 'room' | 'page';
  noindex?: boolean;
}

export const escapeAttr = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const escapeText = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Normalise a site URL to end with exactly one slash. */
export const siteRoot = (url: string): string => url.replace(/\/+$/, '') + '/';

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const pattern = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*("\\s*/?>)`);
  if (!pattern.test(html)) throw new Error(`index.html has no <meta ${attr}="${key}">`);
  return html.replace(
    pattern,
    (_m, open: string, close: string) => open + escapeAttr(value) + close
  );
}

/**
 * The page's structured data: home describes the application; every other
 * route is a page of it, with a breadcrumb back home.
 */
function jsonLd(meta: RouteMeta, root: string): string {
  const url = root + meta.path;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': url,
        url,
        name: meta.title,
        description: meta.description,
        inLanguage: 'vi-VN',
        isPartOf: { '@type': 'WebSite', name: 'Blooom', url: root },
        primaryImageOfPage: root + meta.image
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Blooom', item: root },
          { '@type': 'ListItem', position: 2, name: meta.title.split(' — ')[0], item: url }
        ]
      }
    ]
  };
  // "</" inside a script element would end it early.
  return JSON.stringify(data, null, 2).replace(/<\//g, '<\\/');
}

/** Point every absolute link to the default site at the configured one. */
export function retarget(html: string, from: string, to: string): string {
  return from === to ? html : html.split(siteRoot(from)).join(siteRoot(to));
}

/**
 * The built index.html, re-headed for one route. Everything outside the head
 * metadata (scripts, styles, the splash) stays byte for byte the same, so
 * every route boots the identical app.
 */
export function routeHtml(indexHtml: string, meta: RouteMeta, site: string): string {
  const root = siteRoot(site);
  const url = root + meta.path;
  const share = meta.share ?? meta.description;
  let html = indexHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeText(meta.title)}</title>`);
  html = setMeta(html, 'name', 'description', meta.description);
  html = setMeta(html, 'property', 'og:title', meta.title);
  html = setMeta(html, 'property', 'og:description', share);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:image', root + meta.image);
  html = setMeta(html, 'property', 'og:image:alt', meta.imageAlt);
  html = setMeta(html, 'name', 'twitter:title', meta.title);
  html = setMeta(html, 'name', 'twitter:description', share);
  html = setMeta(html, 'name', 'twitter:image', root + meta.image);

  if (meta.noindex) {
    html = setMeta(html, 'name', 'robots', 'noindex, follow');
    // A not-found page has no canonical address of its own.
    html = html.replace(/[ \t]*<link\s+rel="canonical"[^>]*>\n?/, '');
    html = setMeta(html, 'property', 'og:url', root);
  } else {
    html = html.replace(
      /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
      (_m, open: string, close: string) => open + escapeAttr(url) + close
    );
  }

  html = html.replace(
    /(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/,
    (_m, open: string, close: string) =>
      meta.noindex ? '' : `${open}\n${jsonLd(meta, root)}\n    ${close}`
  );
  return html;
}

export function sitemap(routes: RouteMeta[], site: string, lastmod: string): string {
  const root = siteRoot(site);
  const urls = routes
    .filter((r) => !r.noindex)
    .map((r) => {
      const priority = r.path === '' ? '1.0' : r.kind === 'room' ? '0.8' : '0.5';
      return [
        '  <url>',
        `    <loc>${escapeText(root + r.path)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <priority>${priority}</priority>`,
        '  </url>'
      ].join('\n');
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    ''
  ].join('\n');
}

/** robots.txt: everything public is open; the private workspace and the API are not. */
export function robots(site: string, base: string, workspace: boolean): string {
  const lines = ['User-agent: *', 'Allow: /'];
  if (workspace) lines.push(`Disallow: ${base}api/`, `Disallow: ${base}app`);
  lines.push('', `Sitemap: ${siteRoot(site)}sitemap.xml`, '');
  return lines.join('\n');
}

/**
 * Inline scripts the browser would run (not JSON-LD or other data blocks),
 * as CSP hashes. The workspace shell resolves its theme inline before
 * first paint; the policy allows exactly that script and nothing else.
 */
export function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  for (const match of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = match[1] ?? '';
    if (/\ssrc=/.test(attrs)) continue;
    const type = /\stype="([^"]*)"/.exec(attrs)?.[1];
    if (type && type !== 'module' && type !== 'text/javascript') continue;
    const digest = createHash('sha256')
      .update(match[2] ?? '', 'utf8')
      .digest('base64');
    hashes.push(`'sha256-${digest}'`);
  }
  return hashes;
}

/**
 * The Content-Security-Policy every built page carries, as a <meta> so it
 * holds on any host, static ones included. What a meta policy cannot say
 * (frame-ancestors) is sent as a header by server/index.ts and vercel.json.
 */
export function contentSecurityPolicy(html: string, connect: string[] = []): string {
  const scripts = ["'self'", ...inlineScriptHashes(html)].join(' ');
  return [
    "default-src 'self'",
    `script-src ${scripts}`,
    // Inline <style> for the splash; style attributes are set from script.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    ["connect-src 'self'", ...connect].join(' '),
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');
}

export function withCsp(html: string, policy: string): string {
  const tag = `<meta http-equiv="Content-Security-Policy" content="${escapeAttr(policy)}" />`;
  if (html.includes('http-equiv="Content-Security-Policy"')) return html;
  return html.replace(/(<meta charset="[^"]*"\s*\/?>)/i, `$1\n    ${tag}`);
}
