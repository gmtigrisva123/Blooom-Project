/**
 * /api/auth — sign up, sign in, sign out, the current session, and OAuth.
 */
import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { LIMITS } from '../../shared/kinds.js';
import {
  createAccount,
  nameFromEmail,
  normalizeEmail,
  sessionPayload
} from '../auth/accounts.js';
import { authorizeUrl, exchangeCode, isProvider, safeNext } from '../auth/oauth.js';
import {
  hashPassword,
  needsRehash,
  verifyAgainstDecoy,
  verifyPassword
} from '../auth/password.js';
import { createSession, deleteSession } from '../auth/sessions.js';
import { oauthAccounts, users, type UserRow } from '../db/schema.js';
import {
  clearSessionCookie,
  clientIp,
  currentSession,
  readBody,
  setSessionCookie,
  type AppEnv,
  type Ctx,
  type Deps
} from '../http.js';
import { AppError } from '../lib/errors.js';
import { newToken } from '../lib/ids.js';
import { clearRateLimit, hitRateLimit } from '../lib/rateLimit.js';

const email = z
  .string({ error: 'Bạn nhập email nhé.' })
  .trim()
  .min(1, 'Bạn nhập email nhé.')
  .max(254, 'Email này dài quá.')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Email này chưa đúng dạng, ví dụ ten@example.com.');

const password = z
  .string({ error: 'Bạn nhập mật khẩu nhé.' })
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .max(200, 'Mật khẩu này dài quá.');

const signupSchema = z.object({
  name: z
    .string({ error: 'Bạn muốn được gọi là gì?' })
    .trim()
    .min(1, 'Bạn muốn được gọi là gì?')
    .max(LIMITS.name, `Tên dài tối đa ${LIMITS.name} ký tự.`),
  email,
  password
});

const loginSchema = z.object({
  email,
  password: z
    .string({ error: 'Bạn nhập mật khẩu nhé.' })
    .min(1, 'Bạn nhập mật khẩu nhé.')
    .max(200)
});

const OAUTH_COOKIE = 'blooom_oauth';

export function authRoutes(deps: Deps) {
  const app = new Hono<AppEnv>();
  const { db, env } = deps;

  const tooMany = (resetAt: Date) =>
    new AppError(
      429,
      'too_many_attempts',
      'Bạn thử hơi nhiều lần rồi. Chờ vài phút rồi thử lại nhé.',
      {
        retryAt: resetAt
      }
    );

  const startSession = async (c: Ctx, user: UserRow) => {
    const session = await createSession(db, user.id, {
      ttlDays: env.sessionTtlDays,
      userAgent: c.req.header('user-agent'),
      now: deps.now()
    });
    setSessionCookie(c, env, session.token, session.expiresAt);
  };

  app.get('/session', async (c) => {
    const session = await currentSession(c, deps);
    c.header('Cache-Control', 'no-store');
    return c.json(await sessionPayload(db, env, session?.user ?? null, deps.now()));
  });

  app.post('/signup', async (c) => {
    const body = await readBody(c, signupSchema);
    const limit = await hitRateLimit(db, `signup:ip:${clientIp(c, env)}`, 12, 3600, deps.now());
    if (!limit.allowed) throw tooMany(limit.resetAt);

    const address = normalizeEmail(body.email);
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, address));
    if (existing) {
      throw new AppError(409, 'email_taken', 'Email này đã có tài khoản. Bạn đăng nhập nhé.', {
        fields: { email: 'Email này đã có tài khoản. Bạn đăng nhập nhé.' }
      });
    }
    let user: UserRow;
    try {
      user = await createAccount(
        db,
        {
          email: address,
          name: body.name,
          passwordHash: await hashPassword(body.password, deps.passwordParams)
        },
        deps.now()
      );
    } catch (error) {
      // Two sign-ups for the same address raced; the unique index decided.
      const failure = error as { code?: string; cause?: { code?: string } };
      if ((failure.code ?? failure.cause?.code) === '23505') {
        throw new AppError(
          409,
          'email_taken',
          'Email này đã có tài khoản. Bạn đăng nhập nhé.',
          {
            fields: { email: 'Email này đã có tài khoản. Bạn đăng nhập nhé.' }
          }
        );
      }
      throw error;
    }
    await startSession(c, user);
    return c.json(await sessionPayload(db, env, user, deps.now()), 201);
  });

  app.post('/login', async (c) => {
    const body = await readBody(c, loginSchema);
    const address = normalizeEmail(body.email);
    const now = deps.now();
    const byIp = await hitRateLimit(db, `login:ip:${clientIp(c, env)}`, 30, 600, now);
    const byEmail = await hitRateLimit(db, `login:email:${address}`, 8, 600, now);
    if (!byIp.allowed) throw tooMany(byIp.resetAt);
    if (!byEmail.allowed) throw tooMany(byEmail.resetAt);

    const [user] = await db.select().from(users).where(eq(users.email, address)).limit(1);
    const ok = user?.passwordHash
      ? await verifyPassword(body.password, user.passwordHash)
      : await verifyAgainstDecoy(body.password);
    if (!user || !ok) {
      throw new AppError(
        401,
        'invalid_credentials',
        'Email hoặc mật khẩu chưa đúng. Bạn xem lại nhé.'
      );
    }
    if (user.passwordHash && !deps.passwordParams && needsRehash(user.passwordHash)) {
      await db
        .update(users)
        .set({ passwordHash: await hashPassword(body.password) })
        .where(eq(users.id, user.id));
    }
    await clearRateLimit(db, `login:email:${address}`);
    await startSession(c, user);
    return c.json(await sessionPayload(db, env, user, deps.now()));
  });

  app.post('/logout', async (c) => {
    const session = await currentSession(c, deps);
    if (session) await deleteSession(db, session.sessionId);
    clearSessionCookie(c, env);
    return c.body(null, 204);
  });

  // ---------- OAuth ----------

  app.get('/oauth/:provider/start', (c) => {
    const provider = c.req.param('provider');
    if (!isProvider(provider))
      throw new AppError(404, 'oauth_disabled', 'Cách đăng nhập này chưa được bật.');
    const state = newToken();
    const verifier = newToken();
    const next = safeNext(c.req.query('next'), env.basePath);
    const url = authorizeUrl(env, provider, { state, verifier });
    setCookie(c, OAUTH_COOKIE, JSON.stringify({ provider, state, verifier, next }), {
      httpOnly: true,
      secure: env.appUrl.startsWith('https://'),
      sameSite: 'Lax',
      path: `${env.basePath}api/auth/oauth`,
      maxAge: 600
    });
    return c.redirect(url, 302);
  });

  app.get('/oauth/:provider/callback', async (c) => {
    const provider = c.req.param('provider');
    const loginPage = `${env.basePath}dang-nhap`;
    const fail = (code: string) =>
      c.redirect(`${loginPage}?loi=${encodeURIComponent(code)}`, 302);
    if (!isProvider(provider)) return fail('oauth_disabled');

    const raw = getCookie(c, OAUTH_COOKIE);
    deleteCookie(c, OAUTH_COOKIE, { path: `${env.basePath}api/auth/oauth` });
    let saved: { provider?: string; state?: string; verifier?: string; next?: string } = {};
    try {
      saved = raw ? JSON.parse(raw) : {};
    } catch {
      saved = {};
    }
    const code = c.req.query('code');
    const state = c.req.query('state');
    if (c.req.query('error')) return fail('oauth_cancelled');
    if (!code || !state || !saved.state || !saved.verifier || saved.provider !== provider) {
      return fail('oauth_failed');
    }
    if (state !== saved.state) return fail('oauth_failed');

    try {
      const profile = await exchangeCode(
        env,
        provider,
        { code, verifier: saved.verifier },
        deps.fetch
      );
      const address = normalizeEmail(profile.email);
      const [linked] = await db
        .select({ user: users })
        .from(oauthAccounts)
        .innerJoin(users, eq(users.id, oauthAccounts.userId))
        .where(
          and(
            eq(oauthAccounts.provider, provider),
            eq(oauthAccounts.providerUserId, profile.providerUserId)
          )
        )
        .limit(1);

      let user = linked?.user;
      if (!user) {
        const [byEmail] = await db
          .select()
          .from(users)
          .where(eq(users.email, address))
          .limit(1);
        user =
          byEmail ??
          (await createAccount(
            db,
            {
              email: address,
              name: (profile.name.trim() || nameFromEmail(address)).slice(0, LIMITS.name),
              passwordHash: null
            },
            deps.now()
          ));
        await db.insert(oauthAccounts).values({
          provider,
          providerUserId: profile.providerUserId,
          userId: user.id,
          email: address,
          createdAt: deps.now()
        });
      }
      await startSession(c, user);
      return c.redirect(safeNext(saved.next, env.basePath), 302);
    } catch (error) {
      if (error instanceof AppError) return fail(error.code);
      console.error('[oauth] callback failed:', error);
      return fail('oauth_failed');
    }
  });

  return app;
}
