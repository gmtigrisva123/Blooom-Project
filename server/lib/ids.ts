import { randomBytes } from 'node:crypto';

const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'; // Crockford base32, no look-alikes

export type IdPrefix =
  'usr' | 'ws' | 'rec' | 'rev' | 'task' | 'eval' | 'log' | 'step' | 'rw' | 'pwr';

/** A random, URL-safe id with a readable prefix: "rec_8f3k…". 100 bits. */
export function newId(prefix: IdPrefix): string {
  const bytes = randomBytes(20);
  let out = '';
  for (let i = 0; i < 20; i++) out += ALPHABET[bytes[i]! & 31];
  return `${prefix}_${out}`;
}

/** An unguessable token for session cookies and OAuth state. 256 bits. */
export function newToken(): string {
  return randomBytes(32).toString('base64url');
}
