/**
 * Sign in with Google or GitHub (authorization-code flow with PKCE).
 *
 * A provider is offered only when its client id and secret are configured,
 * so the default install is e-mail and password and nothing else to set up.
 * Accounts are matched on an e-mail address the provider has verified; an
 * unverified address is refused rather than trusted.
 */
import { createHash } from 'node:crypto';
import type { OAuthProviderId } from '../../shared/types.js';
import type { Env, OAuthCredentials } from '../env.js';
import { AppError } from '../lib/errors.js';

export interface OAuthProfile {
  providerUserId: string;
  email: string;
  name: string;
}

interface ProviderSpec {
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  profile(accessToken: string, fetcher: typeof fetch): Promise<OAuthProfile>;
}

const unverified = () =>
  new AppError(
    403,
    'oauth_unverified_email',
    'Tài khoản này chưa có email đã xác minh nên chưa dùng để đăng nhập được.'
  );

const providerFailed = () =>
  new AppError(502, 'oauth_failed', 'Chưa đăng nhập được bằng tài khoản này. Bạn thử lại nhé.');

async function getJson(
  url: string,
  accessToken: string,
  fetcher: typeof fetch
): Promise<unknown> {
  const response = await fetcher(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
      'User-Agent': 'blooom-workspace'
    }
  });
  if (!response.ok) throw providerFailed();
  return response.json();
}

const PROVIDERS: Record<OAuthProviderId, ProviderSpec> = {
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    async profile(accessToken, fetcher) {
      const info = (await getJson(
        'https://openidconnect.googleapis.com/v1/userinfo',
        accessToken,
        fetcher
      )) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
      if (!info.sub || !info.email) throw providerFailed();
      if (info.email_verified !== true) throw unverified();
      return { providerUserId: info.sub, email: info.email, name: info.name ?? '' };
    }
  },
  github: {
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    async profile(accessToken, fetcher) {
      const user = (await getJson('https://api.github.com/user', accessToken, fetcher)) as {
        id?: number;
        name?: string | null;
        login?: string;
      };
      if (!user.id) throw providerFailed();
      const emails = (await getJson(
        'https://api.github.com/user/emails',
        accessToken,
        fetcher
      )) as { email?: string; primary?: boolean; verified?: boolean }[];
      const verified = Array.isArray(emails) ? emails.filter((e) => e.verified && e.email) : [];
      const chosen = verified.find((e) => e.primary) ?? verified[0];
      if (!chosen?.email) throw unverified();
      return {
        providerUserId: String(user.id),
        email: chosen.email,
        name: user.name ?? user.login ?? ''
      };
    }
  }
};

export function isProvider(value: string): value is OAuthProviderId {
  return value === 'google' || value === 'github';
}

export function credentialsFor(env: Env, provider: OAuthProviderId): OAuthCredentials {
  const credentials = env.oauth[provider];
  if (!credentials) {
    throw new AppError(404, 'oauth_disabled', 'Cách đăng nhập này chưa được bật.');
  }
  return credentials;
}

export const redirectUri = (env: Env, provider: OAuthProviderId) =>
  `${env.appUrl}/api/auth/oauth/${provider}/callback`;

export const pkceChallenge = (verifier: string) =>
  createHash('sha256').update(verifier).digest('base64url');

export function authorizeUrl(
  env: Env,
  provider: OAuthProviderId,
  input: { state: string; verifier: string }
): string {
  const spec = PROVIDERS[provider];
  const url = new URL(spec.authorizeUrl);
  url.searchParams.set('client_id', credentialsFor(env, provider).clientId);
  url.searchParams.set('redirect_uri', redirectUri(env, provider));
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', spec.scope);
  url.searchParams.set('state', input.state);
  url.searchParams.set('code_challenge', pkceChallenge(input.verifier));
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export async function exchangeCode(
  env: Env,
  provider: OAuthProviderId,
  input: { code: string; verifier: string },
  fetcher: typeof fetch
): Promise<OAuthProfile> {
  const spec = PROVIDERS[provider];
  const credentials = credentialsFor(env, provider);
  const response = await fetcher(spec.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json'
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: input.code,
      redirect_uri: redirectUri(env, provider),
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      code_verifier: input.verifier
    })
  });
  const token = (await response.json().catch(() => null)) as { access_token?: string } | null;
  if (!response.ok || !token?.access_token) throw providerFailed();
  return spec.profile(token.access_token, fetcher);
}

/** Only ever send people back into this site, and only into the app. */
export function safeNext(next: string | undefined, basePath: string): string {
  const fallback = `${basePath}app`;
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return fallback;
  }
  return next.startsWith(`${basePath}app`) ? next : fallback;
}
