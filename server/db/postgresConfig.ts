/**
 * Turns DATABASE_URL into node-postgres pool settings, with the TLS choice
 * made explicitly instead of left to the URL.
 *
 * Why this exists: node-postgres 8 reads `sslmode=require` as "verify the
 * certificate against the system roots". Supabase signs its database
 * certificates with its own root CA, so that check fails with
 * "self-signed certificate in certificate chain" and nothing connects. Here
 * the mode is decided once, the `ssl*` parameters are stripped from the URL
 * (node-postgres would otherwise let them override `ssl`), and Supabase hosts
 * get an encrypted connection by default.
 */
import type { PoolConfig } from 'pg';

export type DatabaseSsl = 'auto' | 'off' | 'require' | 'verify';

export interface PostgresOptions {
  url: string;
  ssl: DatabaseSsl;
  /** PEM root certificate to verify against (Supabase: Database settings → SSL). */
  caCert?: string | undefined;
  poolMax: number;
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const SSL_PARAMS = ['sslmode', 'ssl', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat'];

export function isSupabaseHost(host: string): boolean {
  return /(^|\.)supabase\.(co|com)$/i.test(host);
}

function resolveMode(url: URL, ssl: DatabaseSsl, caCert: string | undefined): DatabaseSsl {
  if (ssl !== 'auto') return ssl;
  const sslmode = url.searchParams.get('sslmode');
  if (sslmode === 'disable') return 'off';
  if (sslmode === 'verify-full' || sslmode === 'verify-ca') return 'verify';
  if (caCert) return 'verify';
  if (LOCAL_HOSTS.has(url.hostname)) return sslmode ? 'require' : 'off';
  if (isSupabaseHost(url.hostname)) return 'require';
  return sslmode ? 'require' : 'off';
}

export function postgresConfig(options: PostgresOptions): PoolConfig {
  const url = new URL(options.url);
  const mode = resolveMode(url, options.ssl, options.caCert);
  for (const name of SSL_PARAMS) url.searchParams.delete(name);

  // The \n in a pasted environment variable often arrives as the two
  // characters backslash and n.
  const ca = options.caCert?.replace(/\\n/g, '\n');
  const ssl: PoolConfig['ssl'] =
    mode === 'off'
      ? false
      : mode === 'require'
        ? { rejectUnauthorized: false }
        : ca
          ? { rejectUnauthorized: true, ca }
          : { rejectUnauthorized: true };

  return {
    connectionString: url.toString(),
    ssl,
    max: options.poolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000
  };
}
