/**
 * Every setting the server reads, validated once at start-up. Nothing else in
 * the server touches process.env, so a bad value fails loudly here instead of
 * surfacing as a strange error on the first request that needs it.
 */
import { z } from 'zod';

const intFrom = (fallback: number, min: number, max: number) =>
  z
    .string()
    .optional()
    .transform((value) =>
      value === undefined || value.trim() === '' ? fallback : Number(value)
    )
    .pipe(z.number().int().min(min).max(max));

const optional = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  });

const csv = (fallback: string[]) =>
  z
    .string()
    .optional()
    .transform((value) =>
      value === undefined
        ? fallback
        : value
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
    );

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: intFrom(8787, 1, 65535),
  /** Public origin of the site, e.g. https://blooom.example. */
  APP_URL: z.string().url().default('http://localhost:3000'),
  /** Sub-path the site is served under; "/" unless hosted in a folder. */
  BASE_PATH: z.string().default('/'),
  /** Trust X-Forwarded-* (set when running behind a proxy or on Vercel). */
  TRUST_PROXY: z
    .string()
    .optional()
    .transform((value) => value === '1' || value === 'true'),

  DATABASE_URL: optional,
  /**
   * TLS to PostgreSQL. auto: encrypt Supabase hosts and honour sslmode in the
   * URL; off; require (encrypt, do not verify); verify (check the certificate).
   */
  DATABASE_SSL: z.enum(['auto', 'off', 'require', 'verify']).default('auto'),
  /** PEM root certificate for DATABASE_SSL=verify (Supabase publishes one). */
  DATABASE_CA_CERT: optional,
  /** Connections each server process may hold open. */
  DATABASE_POOL_MAX: intFrom(10, 1, 100),
  /** Where the embedded database keeps its files when DATABASE_URL is unset. */
  PGLITE_DIR: z.string().default('.data/pglite'),
  SESSION_TTL_DAYS: intFrom(30, 1, 365),

  // freellmapi. The single-L spelling is the documented one; the double-L
  // spelling (matching the project's own name) is accepted as an alias.
  FREELMAPI_BASE_URL: optional,
  FREELLMAPI_BASE_URL: optional,
  FREELMAPI_API_KEY: optional,
  FREELLMAPI_API_KEY: optional,
  FREELMAPI_MODEL: z.string().default('auto'),
  FREELMAPI_FALLBACK_MODELS: csv(['auto:reliable', 'auto:fast']),
  AI_MAX_ATTEMPTS: intFrom(4, 1, 8),
  AI_ATTEMPT_TIMEOUT_MS: intFrom(60_000, 2_000, 300_000),
  AI_TOTAL_BUDGET_MS: intFrom(110_000, 5_000, 600_000),
  /** Reviews one account may run per hour. */
  AI_HOURLY_LIMIT: intFrom(40, 1, 10_000),

  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,

  /** Resend (resend.com) API key for outgoing mail: password reset links. */
  RESEND_API_KEY: optional,
  /** Sender of outgoing mail, e.g. "Blooom <xin-chao@blooom.example>". */
  MAIL_FROM: optional.pipe(
    z
      .string()
      .regex(
        /^(?:[^<>@]*<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)$/,
        'cần dạng "Tên <dia-chi@ten-mien>" hoặc "dia-chi@ten-mien".'
      )
      .optional()
  ),

  /** Folder of the built site; served by the Node server when it exists. */
  STATIC_DIR: z.string().default('dist')
});

export interface OAuthCredentials {
  clientId: string;
  clientSecret: string;
}

export interface Env {
  nodeEnv: 'development' | 'test' | 'production';
  isProduction: boolean;
  port: number;
  appUrl: string;
  appOrigin: string;
  basePath: string;
  trustProxy: boolean;
  databaseUrl: string | undefined;
  databaseSsl: 'auto' | 'off' | 'require' | 'verify';
  databaseCaCert: string | undefined;
  databasePoolMax: number;
  pgliteDir: string;
  sessionTtlDays: number;
  ai: {
    baseUrl: string | undefined;
    apiKey: string | undefined;
    model: string;
    fallbackModels: string[];
    maxAttempts: number;
    attemptTimeoutMs: number;
    totalBudgetMs: number;
    hourlyLimit: number;
  };
  oauth: {
    google: OAuthCredentials | undefined;
    github: OAuthCredentials | undefined;
  };
  mail: {
    /** Unset: no mail leaves the server (see services/mail.ts for what happens instead). */
    resendApiKey: string | undefined;
    from: string | undefined;
  };
  staticDir: string;
}

export class EnvError extends Error {}

function pair(
  id: string | undefined,
  secret: string | undefined
): OAuthCredentials | undefined {
  return id && secret ? { clientId: id, clientSecret: secret } : undefined;
}

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new EnvError(`Cấu hình môi trường chưa đúng:\n${lines.join('\n')}`);
  }
  const e = parsed.data;
  if (e.RESEND_API_KEY && !e.MAIL_FROM) {
    throw new EnvError(
      'Cấu hình môi trường chưa đúng:\n  MAIL_FROM: có RESEND_API_KEY thì cần cả địa chỉ gửi thư, ví dụ "Blooom <xin-chao@ten-mien-cua-ban>".'
    );
  }
  const basePath = `/${e.BASE_PATH.replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
  const baseUrl = (e.FREELMAPI_BASE_URL ?? e.FREELLMAPI_BASE_URL)?.replace(/\/+$/, '');
  return {
    nodeEnv: e.NODE_ENV,
    isProduction: e.NODE_ENV === 'production',
    port: e.PORT,
    appUrl: e.APP_URL.replace(/\/+$/, ''),
    appOrigin: new URL(e.APP_URL).origin,
    basePath,
    trustProxy: e.TRUST_PROXY,
    databaseUrl: e.DATABASE_URL,
    databaseSsl: e.DATABASE_SSL,
    databaseCaCert: e.DATABASE_CA_CERT,
    databasePoolMax: e.DATABASE_POOL_MAX,
    pgliteDir: e.PGLITE_DIR,
    sessionTtlDays: e.SESSION_TTL_DAYS,
    ai: {
      baseUrl,
      apiKey: e.FREELMAPI_API_KEY ?? e.FREELLMAPI_API_KEY,
      model: e.FREELMAPI_MODEL.trim() || 'auto',
      fallbackModels: e.FREELMAPI_FALLBACK_MODELS,
      maxAttempts: e.AI_MAX_ATTEMPTS,
      attemptTimeoutMs: e.AI_ATTEMPT_TIMEOUT_MS,
      totalBudgetMs: e.AI_TOTAL_BUDGET_MS,
      hourlyLimit: e.AI_HOURLY_LIMIT
    },
    oauth: {
      google: pair(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET),
      github: pair(e.GITHUB_CLIENT_ID, e.GITHUB_CLIENT_SECRET)
    },
    mail: {
      resendApiKey: e.RESEND_API_KEY,
      from: e.MAIL_FROM
    },
    staticDir: e.STATIC_DIR
  };
}
