/**
 * What every route shares: the dependencies handed to the app, the shape of
 * a request's context, the session cookie, and the guards that stand in
 * front of everything private.
 */
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { and, eq } from 'drizzle-orm';
import type { z } from 'zod';
import type { Db } from './db/client.js';
import {
  records,
  workspaces,
  type RecordRow,
  type UserRow,
  type WorkspaceRow
} from './db/schema.js';
import type { Env } from './env.js';
import { AppError, invalid, notFound, unauthorized } from './lib/errors.js';
import { readSession } from './auth/sessions.js';
import type { AiGateway } from './services/aiGateway.js';
import type { Mailer } from './services/mail.js';

export interface Deps {
  env: Env;
  db: Db;
  gateway: AiGateway;
  now: () => Date;
  /** Outbound HTTP for OAuth and mail; swapped for a stub in tests. */
  fetch: typeof fetch;
  /** Outgoing e-mail (services/mail.ts); an outbox the tests can read. */
  mail: Mailer;
  /** Cheaper password hashing for the test suite. */
  passwordParams?: { N: number; r: number; p: number };
  /** A real pause unless replaced; the tests make it instant. */
  sleep?: (ms: number) => Promise<void>;
}

export type AppEnv = {
  Variables: {
    user: UserRow;
    sessionId: string;
  };
};

export type Ctx = Context<AppEnv>;

/** The cookie is host-locked (`__Host-`) whenever the site is on HTTPS. */
export function cookieName(env: Env): string {
  return env.appUrl.startsWith('https://') ? '__Host-blooom_session' : 'blooom_session';
}

export function setSessionCookie(c: Context, env: Env, token: string, expiresAt: Date): void {
  setCookie(c, cookieName(env), token, {
    httpOnly: true,
    secure: env.appUrl.startsWith('https://'),
    sameSite: 'Lax',
    path: '/',
    expires: expiresAt
  });
}

export function clearSessionCookie(c: Context, env: Env): void {
  deleteCookie(c, cookieName(env), {
    path: '/',
    secure: env.appUrl.startsWith('https://')
  });
}

/** Resolve the signed-in user, or null. Re-issues the cookie when the session slides. */
export async function currentSession(c: Context, deps: Deps) {
  const token = getCookie(c, cookieName(deps.env));
  const session = await readSession(deps.db, token, {
    ttlDays: deps.env.sessionTtlDays,
    now: deps.now()
  });
  if (session?.renewedUntil && token) {
    setSessionCookie(c, deps.env, token, session.renewedUntil);
  }
  return session;
}

/** Everything behind this middleware requires a signed-in user. */
export function requireUser(deps: Deps): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const session = await currentSession(c, deps);
    if (!session) throw unauthorized();
    c.set('user', session.user);
    c.set('sessionId', session.sessionId);
    await next();
  };
}

/**
 * Cross-site request forgery guard. A browser attaches `Origin` to every
 * state-changing request; if it is present it must be this site. Together
 * with SameSite=Lax cookies and JSON-only bodies, a page on another origin
 * cannot act as the signed-in user.
 */
export function sameOriginOnly(env: Env): MiddlewareHandler {
  return async (c, next) => {
    const method = c.req.method;
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next();
    const origin = c.req.header('origin');
    const site = c.req.header('sec-fetch-site');
    if (site && site !== 'same-origin' && site !== 'same-site' && site !== 'none') {
      throw new AppError(
        403,
        'cross_site',
        'Yêu cầu này đến từ một trang khác nên đã bị chặn.'
      );
    }
    if (origin) {
      const host = (env.trustProxy && c.req.header('x-forwarded-host')) || c.req.header('host');
      let originHost: string | null = null;
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = null;
      }
      if (origin !== env.appOrigin && (!originHost || originHost !== host)) {
        throw new AppError(
          403,
          'cross_site',
          'Yêu cầu này đến từ một trang khác nên đã bị chặn.'
        );
      }
    }
    return next();
  };
}

/** Best available client address, for throttling only. */
export function clientIp(c: Context, env: Env): string {
  if (env.trustProxy) {
    const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded) return forwarded;
  }
  const incoming = (c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)
    ?.incoming;
  return incoming?.socket?.remoteAddress ?? 'local';
}

/** Parse and validate a JSON body; problems come back per field, in Vietnamese. */
export async function readBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new AppError(400, 'bad_json', 'Dữ liệu gửi lên chưa đúng định dạng.');
  }
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    fields[key] ??= issue.message;
  }
  throw invalid(fields);
}

/** A workspace the user owns, or 404 — never a hint that it exists for someone else. */
export async function ownedWorkspace(db: Db, user: UserRow, id: string): Promise<WorkspaceRow> {
  const [row] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.id, id), eq(workspaces.ownerId, user.id)))
    .limit(1);
  if (!row) throw notFound('Không gian này');
  return row;
}

export async function ownedRecord(db: Db, user: UserRow, id: string): Promise<RecordRow> {
  const [row] = await db
    .select({ record: records })
    .from(records)
    .innerJoin(workspaces, eq(workspaces.id, records.workspaceId))
    .where(and(eq(records.id, id), eq(workspaces.ownerId, user.id)))
    .limit(1);
  if (!row) throw notFound('Ghi chép này');
  return row.record;
}
