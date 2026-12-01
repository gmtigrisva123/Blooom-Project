/**
 * Password reset links.
 *
 * Asking for a link mints a random 256-bit token that goes out by e-mail;
 * the database keeps only its SHA-256 and a 30-minute expiry, so a leaked
 * database cannot be turned into working links. Asking again voids every
 * earlier unused link. Spending a link is a single conditional update, so
 * two tabs racing with the same link cannot both set a password.
 */
import { and, eq, gt, isNull, lt } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { passwordResets, sessions, users, type UserRow } from '../db/schema.js';
import { newId, newToken } from '../lib/ids.js';
import { hashToken } from './sessions.js';

export const RESET_TTL_MINUTES = 30;

/** Longer than any token newToken() makes; anything bigger is not worth hashing. */
const MAX_TOKEN_LENGTH = 128;

export async function createPasswordReset(db: Db, userId: string, now: Date): Promise<string> {
  const token = newToken();
  await db.transaction(async (tx) => {
    await tx
      .delete(passwordResets)
      .where(and(eq(passwordResets.userId, userId), isNull(passwordResets.usedAt)));
    await tx.insert(passwordResets).values({
      id: newId('pwr'),
      userId,
      tokenHash: hashToken(token),
      createdAt: now,
      expiresAt: new Date(now.getTime() + RESET_TTL_MINUTES * 60_000)
    });
  });
  return token;
}

const usable = (token: string, now: Date) =>
  and(
    eq(passwordResets.tokenHash, hashToken(token)),
    isNull(passwordResets.usedAt),
    gt(passwordResets.expiresAt, now)
  );

/** The account a link belongs to, while the link can still be used. */
export async function findPasswordReset(
  db: Db,
  token: string,
  now: Date
): Promise<UserRow | null> {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const [row] = await db
    .select({ user: users })
    .from(passwordResets)
    .innerJoin(users, eq(users.id, passwordResets.userId))
    .where(usable(token, now))
    .limit(1);
  return row?.user ?? null;
}

/**
 * Spend a link: store the new password, end every session of the account and
 * void its other links, all or nothing. Null when the link was already used,
 * has expired, or never existed.
 */
export async function completePasswordReset(
  db: Db,
  token: string,
  passwordHash: string,
  now: Date
): Promise<UserRow | null> {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  return db.transaction(async (tx) => {
    const [spent] = await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(usable(token, now))
      .returning({ userId: passwordResets.userId });
    if (!spent) return null;
    const [user] = await tx
      .update(users)
      .set({ passwordHash, updatedAt: now })
      .where(eq(users.id, spent.userId))
      .returning();
    await tx.delete(sessions).where(eq(sessions.userId, spent.userId));
    await tx
      .delete(passwordResets)
      .where(and(eq(passwordResets.userId, spent.userId), isNull(passwordResets.usedAt)));
    return user ?? null;
  });
}

/** Expired links, used or not, are only dead rows. */
export async function deleteExpiredPasswordResets(db: Db, now: Date): Promise<void> {
  await db.delete(passwordResets).where(lt(passwordResets.expiresAt, now));
}
