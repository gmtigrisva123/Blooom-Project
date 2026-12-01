import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import {
  contentSecurityPolicy,
  retarget,
  robots,
  routeHtml,
  sitemap,
  withCsp,
  type RouteMeta
} from './html.js';
import { zip } from './zip.js';

const INDEX = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const SITE = 'https://blooom-project.vercel.app/';

const tho: RouteMeta = {
  path: 'tho',
  title: 'Thở: một phút để bình tĩnh lại — Blooom',
  description: 'Bốn bài thở có hướng dẫn "và" <thẻ> & dấu',
  share: 'Một đến năm phút thở có hướng dẫn.',
  image: 'og/tho.png',
  imageAlt: 'Thở — Một phút để bình tĩnh lại',
  kind: 'room'
};

test('routeHtml re-heads the page for one route and escapes what it writes', () => {
  const html = routeHtml(INDEX, tho, SITE);
  assert.match(html, /<title>Thở: một phút để bình tĩnh lại — Blooom<\/title>/);
  assert.match(
    html,
    /<meta\s+name="description"\s+content="Bốn bài thở có hướng dẫn &quot;và&quot; &lt;thẻ&gt; &amp; dấu"/
  );
  assert.match(
    html,
    /<link\s+rel="canonical"\s+href="https:\/\/blooom-project\.vercel\.app\/tho"/
  );
  assert.match(html, /property="og:url" content="https:\/\/blooom-project\.vercel\.app\/tho"/);
  assert.match(
    html,
    /property="og:image" content="https:\/\/blooom-project\.vercel\.app\/og\/tho\.png"/
  );
  assert.match(
    html,
    /name="twitter:description"\s+content="Một đến năm phút thở có hướng dẫn\."/
  );
  const ld = JSON.parse(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]!
  );
  assert.equal(ld['@graph'][0]['@id'], `${SITE}tho`);
  assert.equal(ld['@graph'][1].itemListElement[1].name, 'Thở: một phút để bình tĩnh lại');
  // The app itself is untouched.
  assert.ok(html.includes('<div id="splash"'));
  assert.ok(html.includes('src="/src/main.jsx"'));
});

test('routeHtml keeps a not-found page out of the index', () => {
  const html = routeHtml(INDEX, { ...tho, path: '404', noindex: true }, SITE);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.doesNotMatch(html, /application\/ld\+json/);
});

test('retarget moves every absolute link to another site root', () => {
  const html = retarget(INDEX, SITE, 'https://blooom.vn');
  assert.ok(!html.includes(SITE));
  assert.match(html, /<link\s+rel="canonical"\s+href="https:\/\/blooom\.vn\/"/);
});

test('sitemap lists indexable routes; robots points to it and fences off the workspace', () => {
  const xml = sitemap(
    [{ ...tho, path: '' }, tho, { ...tho, path: '404', noindex: true }],
    'https://blooom.vn',
    '2026-12-01'
  );
  assert.equal(xml.match(/<url>/g)?.length, 2);
  assert.match(xml, /<loc>https:\/\/blooom\.vn\/tho<\/loc>/);
  assert.match(xml, /<lastmod>2026-12-01<\/lastmod>/);
  assert.doesNotMatch(xml, /404/);

  const txt = robots('https://blooom.vn/', '/', true);
  assert.match(txt, /Disallow: \/api\//);
  assert.match(txt, /Disallow: \/app/);
  assert.match(txt, /Sitemap: https:\/\/blooom\.vn\/sitemap\.xml/);
  assert.doesNotMatch(robots('https://x.dev', '/', false), /Disallow/);
});

test('zip writes an archive whose entries read back intact', () => {
  const files = [
    { name: 'thông-cáo.md', data: Buffer.from('# Blooom\n'.repeat(50)) },
    { name: 'ảnh/blooom.png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]) }
  ];
  const archive = zip(files, new Date(2026, 11, 1, 9, 30));
  const end = archive.length - 22;
  assert.equal(archive.readUInt32LE(end), 0x06054b50);
  assert.equal(archive.readUInt16LE(end + 10), 2);
  let at = archive.readUInt32LE(end + 16);
  for (const file of files) {
    assert.equal(archive.readUInt32LE(at), 0x02014b50);
    const method = archive.readUInt16LE(at + 10);
    const size = archive.readUInt32LE(at + 20);
    const nameLength = archive.readUInt16LE(at + 28);
    const local = archive.readUInt32LE(at + 42);
    assert.equal(archive.toString('utf8', at + 46, at + 46 + nameLength), file.name);
    const start = local + 30 + archive.readUInt16LE(local + 26);
    const body = archive.subarray(start, start + size);
    const data = method === 8 ? inflateRawSync(body) : body;
    assert.deepEqual(data, file.data);
    at += 46 + nameLength;
  }
});

test('the content policy allows exactly the inline scripts that run', () => {
  const html = [
    '<html><head><meta charset="UTF-8" />',
    '<script>document.documentElement.dataset.theme = "dark";</script>',
    '<script type="application/ld+json">{"@type":"WebPage"}</script>',
    '<script type="module" src="/assets/app.js"></script>',
    '</head></html>'
  ].join('\n');
  const policy = contentSecurityPolicy(html, ['https://api.open-meteo.com']);
  // sha256 of the one executable inline script, computed independently.
  const expected = createHash('sha256')
    .update('document.documentElement.dataset.theme = "dark";')
    .digest('base64');
  assert.match(
    policy,
    new RegExp(`script-src 'self' 'sha256-${expected.replace(/[+/]/g, '\\$&')}'(;|$)`)
  );
  assert.equal(policy.match(/sha256-/g)?.length, 1);
  assert.match(policy, /connect-src 'self' https:\/\/api\.open-meteo\.com/);
  assert.match(policy, /object-src 'none'/);

  const out = withCsp(html, policy);
  assert.match(
    out,
    /<meta charset="UTF-8" \/>\n {4}<meta http-equiv="Content-Security-Policy"/
  );
  assert.equal(withCsp(out, policy), out);
});
