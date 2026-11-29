/**
 * Password hashing with scrypt (Node's own crypto, no native add-on).
 *
 * A stored hash carries its own parameters — "scrypt:N:r:p:salt:hash" — so
 * the cost can be raised later and old hashes are upgraded the next time
 * their owner signs in (see needsRehash).
 */
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

interface Params {
  N: number;
  r: number;
  p: number;
}

/** OWASP's scrypt recommendation with p raised to trade memory for time. */
const CURRENT: Params = { N: 2 ** 15, r: 8, p: 3 };
const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer, params: Params): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(
      password.normalize('NFKC'),
      salt,
      KEY_LENGTH,
      { ...params, maxmem: 256 * params.N * params.r },
      (error, key) => (error ? reject(error) : resolve(key))
    );
  });
}

export async function hashPassword(
  password: string,
  params: Params = CURRENT
): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, params);
  return [
    'scrypt',
    params.N,
    params.r,
    params.p,
    salt.toString('base64url'),
    key.toString('base64url')
  ].join(':');
}

function parse(stored: string): { params: Params; salt: Buffer; key: Buffer } | null {
  const [scheme, N, r, p, salt, key] = stored.split(':');
  if (scheme !== 'scrypt' || !N || !r || !p || !salt || !key) return null;
  const params = { N: Number(N), r: Number(r), p: Number(p) };
  if (
    !Number.isInteger(params.N) ||
    !Number.isInteger(params.r) ||
    !Number.isInteger(params.p)
  ) {
    return null;
  }
  return { params, salt: Buffer.from(salt, 'base64url'), key: Buffer.from(key, 'base64url') };
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parse(stored);
  if (!parsed) return false;
  try {
    const key = await derive(password, parsed.salt, parsed.params);
    return key.length === parsed.key.length && timingSafeEqual(key, parsed.key);
  } catch {
    return false;
  }
}

export function needsRehash(stored: string): boolean {
  const parsed = parse(stored);
  if (!parsed) return true;
  const { N, r, p } = parsed.params;
  return N !== CURRENT.N || r !== CURRENT.r || p !== CURRENT.p;
}

let decoy: Promise<string> | undefined;

/**
 * Spend the same time as a real check when the e-mail is unknown, so the
 * response time does not reveal which addresses have an account.
 */
export async function verifyAgainstDecoy(password: string): Promise<false> {
  decoy ??= hashPassword('blooom-decoy-password');
  await verifyPassword(password, await decoy);
  return false;
}

/** Cheaper parameters for the test suite only. */
export const TEST_PARAMS: Params = { N: 2 ** 10, r: 8, p: 1 };
