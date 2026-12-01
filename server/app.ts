/**
 * The HTTP application: every /api route, its guards and its error format.
 * It is a plain fetch handler, so the same object runs under Node
 * (server/index.ts), on Vercel (api/index.ts) and inside the tests.
 */
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import type { ApiErrorBody } from '../shared/types.js';
import { openDatabase, type Database } from './db/client.js';
import type { Env } from './env.js';
import { requireUser, sameOriginOnly, type AppEnv, type Deps } from './http.js';
import { AppError } from './lib/errors.js';
import { accountRoutes } from './routes/account.js';
import { authRoutes } from './routes/auth.js';
import { recordRoutes } from './routes/records.js';
import { workspaceRoutes } from './routes/workspaces.js';
import { AiGateway } from './services/aiGateway.js';
import { createMailer } from './services/mail.js';

export function createApp(deps: Deps) {
  const api = new Hono<AppEnv>();

  api.use('*', secureHeaders({ xFrameOptions: 'DENY', referrerPolicy: 'same-origin' }));
  api.use('*', sameOriginOnly(deps.env));
  api.use(
    '*',
    bodyLimit({
      maxSize: 256 * 1024,
      onError: () => {
        throw new AppError(413, 'too_long', 'Nội dung gửi lên lớn quá.');
      }
    })
  );
  // Nothing under /api is ever safe to cache or to index.
  api.use('*', async (c, next) => {
    await next();
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
    c.header('X-Robots-Tag', 'noindex');
  });

  api.get('/health', (c) => c.json({ ok: true }));
  api.route('/auth', authRoutes(deps));

  // Everything below belongs to a signed-in person.
  const guarded = new Hono<AppEnv>();
  guarded.use('*', requireUser(deps));
  guarded.get('/ai/status', async (c) => c.json(await deps.gateway.status()));
  guarded.route('/account', accountRoutes(deps));
  guarded.route('/workspaces', workspaceRoutes(deps));
  guarded.route('/', recordRoutes(deps));
  api.route('/', guarded);
  // Anything else under /api is a JSON 404. Without this an unknown API path
  // would fall through to the static site and come back as a page of HTML.
  api.all('*', () => {
    throw new AppError(404, 'not_found', 'Không tìm thấy đường dẫn này.');
  });

  const app = new Hono();
  app.route(`${deps.env.basePath}api`, api);

  app.notFound((c) =>
    c.json<ApiErrorBody>(
      { error: { code: 'not_found', message: 'Không tìm thấy đường dẫn này.' } },
      404
    )
  );

  app.onError((error, c) => {
    if (error instanceof AppError) {
      if (error.retryAt) {
        const seconds = Math.max(1, Math.ceil((error.retryAt.getTime() - Date.now()) / 1000));
        c.header('Retry-After', String(seconds));
      }
      return c.json<ApiErrorBody>({ error: error.toBody() }, error.status);
    }
    console.error('[api] unhandled error:', error);
    return c.json<ApiErrorBody>(
      {
        error: {
          code: 'internal',
          message: 'Có trục trặc ở phía Blooom. Bạn thử lại sau một lát nhé.'
        }
      },
      500
    );
  });

  return app;
}

export type App = ReturnType<typeof createApp>;

export function createGateway(env: Env): AiGateway {
  return new AiGateway({
    baseUrl: env.ai.baseUrl,
    apiKey: env.ai.apiKey,
    model: env.ai.model,
    fallbackModels: env.ai.fallbackModels,
    maxAttempts: env.ai.maxAttempts,
    attemptTimeoutMs: env.ai.attemptTimeoutMs,
    totalBudgetMs: env.ai.totalBudgetMs
  });
}

/** Open the database and build the app with production dependencies. */
export async function bootstrap(
  env: Env
): Promise<{ app: App; deps: Deps; database: Database }> {
  const database = await openDatabase({
    databaseUrl: env.databaseUrl,
    databaseSsl: env.databaseSsl,
    databaseCaCert: env.databaseCaCert,
    poolMax: env.databasePoolMax,
    pgliteDir: env.pgliteDir
  });
  const outbound: typeof fetch = (input, init) => fetch(input, init);
  const deps: Deps = {
    env,
    db: database.db,
    gateway: createGateway(env),
    now: () => new Date(),
    fetch: outbound,
    mail: createMailer(env, outbound)
  };
  return { app: createApp(deps), deps, database };
}
