/**
 * The Node entry point: `npm run dev:api` in development, `npm start` in
 * production. Besides the API it can serve the built site from dist/, so one
 * process on one port is a complete deployment.
 *
 * Signed-out visitors never receive the workspace shell: a request for
 * /app/* without a valid session is redirected to the sign-in page before
 * any file is read. The page that spends a password reset link is open to
 * everyone, signed in or not.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import type { Context } from 'hono';
import { deleteExpiredPasswordResets } from './auth/passwordResets.js';
import { deleteExpiredSessions } from './auth/sessions.js';
import { bootstrap } from './app.js';
import { EnvError, loadEnv } from './env.js';
import { currentSession } from './http.js';
import { sweepRateLimits } from './lib/rateLimit.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: the environment itself is the configuration.
}

async function main() {
  const env = loadEnv();
  const { app, deps, database } = await bootstrap(env);
  const base = env.basePath;

  const staticDir = resolve(env.staticDir);
  const shell = join(staticDir, 'app.html');
  const landing = join(staticDir, 'index.html');
  const hasSite = existsSync(landing);

  if (hasSite) {
    const html = (file: string) => (c: Context) => {
      c.header('Cache-Control', 'no-cache');
      c.header('X-Frame-Options', 'DENY');
      c.header('X-Content-Type-Options', 'nosniff');
      c.header('Referrer-Policy', 'same-origin');
      return c.html(readFileSync(file, 'utf8'));
    };
    const hasShell = existsSync(shell);

    if (hasShell) {
      const workspace = html(shell);
      const guard = async (c: Context) => {
        const session = await currentSession(c, deps);
        if (!session) {
          const next = encodeURIComponent(c.req.path + (new URL(c.req.url).search || ''));
          return c.redirect(`${base}dang-nhap?next=${next}`, 302);
        }
        return workspace(c);
      };
      const entry = async (c: Context) => {
        const session = await currentSession(c, deps);
        return session ? c.redirect(`${base}app`, 302) : workspace(c);
      };
      app.get(`${base}app`, guard);
      app.get(`${base}app/*`, guard);
      app.get(`${base}dang-nhap`, entry);
      app.get(`${base}dang-ky`, entry);
      app.get(`${base}quen-mat-khau`, entry);
      // A reset link works whoever is signed in on this browser.
      app.get(`${base}dat-lai-mat-khau`, workspace);
    }

    app.use(
      `${base}assets/*`,
      serveStatic({
        root: env.staticDir,
        rewriteRequestPath: (path) => path.slice(base.length - 1),
        onFound: (_path, c) => {
          c.header('Cache-Control', 'public, max-age=31536000, immutable');
        }
      })
    );
    app.use(
      `${base}*`,
      serveStatic({
        root: env.staticDir,
        rewriteRequestPath: (path) => path.slice(base.length - 1)
      })
    );
    // Deep links to an instrument (/tho, /dem-nay…) open the landing app.
    app.get(`${base}*`, html(landing));
  }

  // Expired sessions, reset links and old throttle counters are dead weight;
  // sweep them now and then.
  const sweep = () =>
    Promise.all([
      deleteExpiredSessions(deps.db, new Date()),
      deleteExpiredPasswordResets(deps.db, new Date()),
      sweepRateLimits(deps.db, new Date())
    ]).catch(() => undefined);
  void sweep();
  const sweeper = setInterval(sweep, 6 * 60 * 60 * 1000);
  sweeper.unref();

  const server = serve({ fetch: app.fetch, port: env.port }, (info) => {
    const ai = env.ai.baseUrl
      ? `freellmapi tại ${env.ai.baseUrl}`
      : 'chưa cấu hình (FREELMAPI_BASE_URL)';
    const mail = env.mail.resendApiKey
      ? `Resend, gửi từ ${env.mail.from}`
      : deps.mail.enabled
        ? 'chưa cấu hình (RESEND_API_KEY) — liên kết đặt lại mật khẩu in ra đây'
        : 'chưa cấu hình (RESEND_API_KEY) — tắt đặt lại mật khẩu qua email';
    console.log(`Blooom API   http://localhost:${info.port}${base}api`);
    console.log(
      `Cơ sở dữ liệu ${database.engine === 'postgres' ? 'PostgreSQL' : `PGlite (${env.pgliteDir})`}`
    );
    console.log(`AI           ${ai}`);
    console.log(`Thư          ${mail}`);
    if (hasSite) console.log(`Trang web    http://localhost:${info.port}${base}`);
  });

  const shutdown = () => {
    clearInterval(sweeper);
    server.close(() => {
      database.close().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  if (error instanceof EnvError) console.error(error.message);
  else console.error('Không khởi động được máy chủ:', error);
  process.exit(1);
});
