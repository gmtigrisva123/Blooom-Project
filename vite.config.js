import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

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

export default defineConfig(({ command, isPreview }) => ({
  // `vite preview` serves the built output, whose asset URLs already carry
  // BASE_PATH, so preview has to mirror the build.
  base: command === 'build' || isPreview ? BASE_PATH : '/',
  plugins: [leanShaders(), stylesAfterSplash(), ...(WORKSPACE ? [workspaceRoutes()] : [])],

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
