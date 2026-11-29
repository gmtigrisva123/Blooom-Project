/**
 * Vercel entry point. Every request under /api is rewritten here (see
 * vercel.json) and handed to the same Hono app the Node server runs.
 * The database must be PostgreSQL on Vercel: set DATABASE_URL.
 */
import { handle } from 'hono/vercel';
import { bootstrap } from '../server/app.js';
import { EnvError, loadEnv } from '../server/env.js';

// A serverless function has no disk to keep the embedded database on.
if (!process.env.DATABASE_URL) {
  throw new EnvError(
    'Thiếu DATABASE_URL. Trên Vercel, Blooom cần một cơ sở dữ liệu PostgreSQL (Neon, Supabase…).'
  );
}

// Built once per warm instance and reused across invocations.
const ready = bootstrap(loadEnv({ TRUST_PROXY: '1', ...process.env })).then(({ app }) =>
  handle(app)
);

const handler = async (request: Request): Promise<Response> => (await ready)(request);

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
export const PUT = handler;
export const DELETE = handler;
export const OPTIONS = handler;
