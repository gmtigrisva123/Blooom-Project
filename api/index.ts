/**
 * Vercel entry point. Every request under /api is rewritten here (see
 * vercel.json) and handed to the same Hono app the Node server runs.
 * The database must be PostgreSQL on Vercel (Supabase, Neon…): set
 * DATABASE_URL. See supabase/README.md.
 */
import { handle } from 'hono/vercel';
import { bootstrap } from '../server/app.js';
import { EnvError, loadEnv } from '../server/env.js';

type Handler = (request: Request) => Response | Promise<Response>;

const unavailable = (message: string): Response =>
  Response.json({ code: 'server_unavailable', message }, { status: 503 });

let ready: Promise<Handler> | undefined;

function start(): Promise<Handler> {
  // A serverless function has no disk to keep the embedded database on.
  if (!process.env.DATABASE_URL) {
    return Promise.reject(
      new EnvError(
        'Thiếu DATABASE_URL. Trên Vercel, Blooom cần một cơ sở dữ liệu PostgreSQL (Supabase, Neon…).'
      )
    );
  }
  // Each warm instance is its own process: a few connections each is plenty,
  // and keeps many instances from exhausting the database's connection limit.
  return bootstrap(loadEnv({ TRUST_PROXY: '1', DATABASE_POOL_MAX: '3', ...process.env })).then(
    ({ app }) => handle(app)
  );
}

const handler = async (request: Request): Promise<Response> => {
  ready ??= start();
  let app: Handler;
  try {
    app = await ready;
  } catch (error) {
    // Do not keep a failed start for the life of the instance: the next
    // request tries again (the database may simply have been waking up).
    ready = undefined;
    console.error('[api] could not start:', error);
    return unavailable(
      error instanceof EnvError
        ? error.message
        : 'Máy chủ chưa kết nối được cơ sở dữ liệu. Bạn thử lại sau ít phút nhé.'
    );
  }
  return app(request);
};

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const PUT = handler;
export const DELETE = handler;
export const OPTIONS = handler;
