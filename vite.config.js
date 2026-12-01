import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { DEFAULT_SITE_URL, NOT_FOUND_META, ROUTES } from './src/app/meta.js';
import {
  contentSecurityPolicy,
  retarget,
  robots,
  routeHtml,
  sitemap,
  withCsp
} from './scripts/site/html.ts';
import { zip } from './scripts/site/zip.ts';

/**
 * GitHub Pages serves the site from https://<user>.github.io/<repo>/, so the
 * production build needs that sub-path as its base. Dev stays on "/".
 * Vercel (vercel.json) and the Lighthouse job override it with BASE_PATH=/.
 */
const BASE_PATH = process.env.BASE_PATH ?? '/Blooom-Project/';

/**
 * The workspace (accounts, notes, AI reviews) needs the API server next to
 * it. A purely static host such as GitHub Pages builds with
 * VITE_WORKSPACE=off: app.html is left out and the landing page hides its
 * sign-in links.
 */
const WORKSPACE = process.env.VITE_WORKSPACE !== 'off';

/**
 * The public address of the site, for canonical links, share cards and the
 * sitemap. Every build points them at the primary deployment unless told
 * otherwise, so a mirror (GitHub Pages) never competes with it in search.
 */
const SITE_URL = process.env.SITE_URL || DEFAULT_SITE_URL;

/** The only outside hosts the browser calls: Trời hôm nay's weather and air. */
const OPEN_METEO = [
  'https://api.open-meteo.com',
  'https://air-quality-api.open-meteo.com',
  'https://geocoding-api.open-meteo.com'
];

/** Paths that belong to the workspace app (app.html) rather than the landing. */
const WORKSPACE_ROUTE =
  /^(?:app(?:\/.*)?|dang-nhap|dang-ky|quen-mat-khau|dat-lai-mat-khau)\/?$/;

/**
 * In dev and preview, serve app.html for every workspace route, the way
 * vercel.json and server/index.ts do in production.
 */
function workspaceRoutes() {
  const rewrite = (base) => (req, _res, next) => {
    const [path, query = ''] = (req.url ?? '').split('?');
    if (path.startsWith(base) && WORKSPACE_ROUTE.test(path.slice(base.length))) {
      req.url = `${base}app.html${query ? `?${query}` : ''}`;
    }
    next();
  };
  return {
    name: 'blooom-workspace-routes',
    configureServer(server) {
      server.middlewares.use(rewrite(server.config.base));
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite(server.config.base));
    }
  };
}

/**
 * Move the built stylesheet from <head> to the end of <body>. A stylesheet in
 * the head blocks the first paint; at the end of the body it does not, so the
 * inline splash (the pre-dawn sky) appears as soon as the HTML arrives. The
 * app waits for the sheet itself before lifting the splash (src/main.jsx).
 */
function stylesAfterSplash() {
  return {
    name: 'blooom-styles-after-splash',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        // Only the landing has the inline splash this trick exists for.
        if (!ctx.filename.endsWith('index.html')) return html;
        const links = [];
        const out = html.replace(
          /[ \t]*<link rel="stylesheet"[^>]*href="[^"]+\.css"[^>]*>\n?/g,
          (tag) => {
            links.push(tag.trim().replace('<link ', '<link data-app-css '));
            return '';
          }
        );
        if (!links.length) return html;
        return out.replace('</body>', `  ${links.join('\n    ')}\n  </body>`);
      }
    }
  };
}

/**
 * Shaders are imported as text (`?raw`) and compiled by the browser, so
 * their comments and indentation would ship to every visitor. Strip both
 * from the built bundle; preprocessor lines keep a line to themselves.
 */
function leanShaders() {
  return {
    name: 'blooom-lean-shaders',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!/\.glsl\?raw$/.test(id)) return null;
      const source = JSON.parse(code.slice(code.indexOf('"'), code.lastIndexOf('"') + 1));
      const lean = source
        .replace(/\/\/.*$/gm, '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => (line.startsWith('#') ? `\n${line}\n` : `${line} `))
        .join('')
        .replace(/ {2,}/g, ' ')
        .replace(/ ?([{}();,=*/<>?:]) ?/g, '$1')
        .trim();
      return { code: `export default ${JSON.stringify(lean)};`, map: null };
    }
  };
}

/**
 * One HTML file per route. The landing is a single-page app, but crawlers
 * that build link previews read only the HTML of the URL they are given, so
 * each instrument and page gets a copy of index.html with its own title,
 * description, canonical link, share picture and structured data
 * (scripts/site/html.ts). Also writes 404.html, sitemap.xml and robots.txt,
 * and packs the press kit into one zip for the press page.
 */
function siteRoutes() {
  let outDir = 'dist';
  return {
    name: 'blooom-site-routes',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        // Only the landing talks to anyone but its own origin: the weather.
        const connect = ctx.filename.endsWith('index.html') ? OPEN_METEO : [];
        const out = retarget(html, DEFAULT_SITE_URL, SITE_URL);
        return withCsp(out, contentSecurityPolicy(out, connect));
      }
    },
    writeBundle() {
      const index = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const meta of ROUTES.slice(1)) {
        writeFileSync(join(outDir, `${meta.path}.html`), routeHtml(index, meta, SITE_URL));
      }
      writeFileSync(join(outDir, '404.html'), routeHtml(index, NOT_FOUND_META, SITE_URL));
      const today = new Date().toISOString().slice(0, 10);
      writeFileSync(join(outDir, 'sitemap.xml'), sitemap(ROUTES, SITE_URL, today));
      writeFileSync(join(outDir, 'robots.txt'), robots(SITE_URL, BASE_PATH, WORKSPACE));
      pressKit(outDir);
    }
  };
}

/**
 * The press kit: the written material from docs/press next to the images in
 * public/press, and all of it as one archive.
 */
function pressKit(outDir) {
  const dir = join(outDir, 'press');
  mkdirSync(dir, { recursive: true });
  const docs = fileURLToPath(new URL('./docs/press', import.meta.url));
  if (existsSync(docs)) {
    for (const name of readdirSync(docs)) {
      if (name.endsWith('.md')) writeFileSync(join(dir, name), readFileSync(join(docs, name)));
    }
  }
  const archive = 'blooom-bo-tu-lieu.zip';
  const files = [];
  const walk = (folder) => {
    for (const name of readdirSync(folder).sort()) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) {
        if (name !== 'thumbs') walk(path);
      } else if (name !== archive && !name.startsWith('.')) {
        files.push(path);
      }
    }
  };
  walk(dir);
  if (!files.length) return;
  const entries = files.map((path) => ({
    name: `blooom-bo-tu-lieu/${relative(dir, path).split('\\').join('/')}`,
    data: readFileSync(path)
  }));
  writeFileSync(join(dir, archive), zip(entries));
}

export default defineConfig(({ command, isPreview }) => ({
  // `vite preview` serves the built output, whose asset URLs already carry
  // BASE_PATH, so preview has to mirror the build.
  base: command === 'build' || isPreview ? BASE_PATH : '/',
  plugins: [
    leanShaders(),
    stylesAfterSplash(),
    siteRoutes(),
    ...(WORKSPACE ? [workspaceRoutes()] : [])
  ],

  resolve: {
    alias: { '@shared': fileURLToPath(new URL('./shared', import.meta.url)) }
  },

  // Preact through Vite's built-in Oxc transform: no Babel, no React plugin.
  // The automatic runtime imports `preact/jsx-runtime` on its own.
  oxc: {
    jsx: { runtime: 'automatic', importSource: 'preact' }
  },
  // The dev dependency scanner transforms JSX on its own and does not read
  // `oxc`, so it needs the same import source.
  optimizeDeps: {
    rolldownOptions: {
      transform: { jsx: { runtime: 'automatic', importSource: 'preact' } }
    }
  },

  server: {
    port: Number(process.env.WEB_PORT) || 3000,
    open: false,
    // The browser talks to one origin; /api is handed to the API server.
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:8787' }
    }
  },
  preview: {
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:8787' }
    }
  },

  build: {
    outDir: 'dist',
    sourcemap: false,
    // Every room is a lazy chunk; the landing must stay small on its own.
    chunkSizeWarningLimit: 160,
    rollupOptions: {
      // Two pages: the landing (index.html) and the workspace (app.html).
      input: WORKSPACE ? { main: 'index.html', app: 'app.html' } : { main: 'index.html' },
      output: {
        // Preact changes far less often than the app, so it keeps its own
        // long-lived cache entry across deploys.
        manualChunks(id) {
          if (id.includes('node_modules/preact')) return 'preact';
        }
      }
    }
  }
}));
