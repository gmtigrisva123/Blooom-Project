/**
 * Server-side sessions.
 *
 * Signing in creates a random 256-bit token. The browser keeps the token in
 * an HttpOnly cookie; the database keeps only its SHA-256, so a leaked
 * database cannot be replayed as a session. Sessions slide: each visit more
 * than an hour after the last pushes the expiry out again.
 */
import { createHash } from 'node:crypto';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { sessions, users, type UserRow } from '../db/schema.js';
import { newToken } from '../lib/ids.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(
  db: Db,
  userId: string,
  options: { ttlDays: number; userAgent?: string | undefined; now: Date }
): Promise<{ token: string; expiresAt: Date }> {
  const token = newToken();
  const expiresAt = new Date(options.now.getTime() + options.ttlDays * DAY);
  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    createdAt: options.now,
    lastSeenAt: options.now,
    expiresAt,
    userAgent: options.userAgent?.slice(0, 300) ?? null
  });
  return { token, expiresAt };
}

export interface ActiveSession {
  sessionId: string;
  user: UserRow;
  /** Set when the expiry was pushed out and the cookie should be re-issued. */
  renewedUntil: Date | null;
}

export async function readSession(
  db: Db,
  token: string | undefined,
  options: { ttlDays: number; now: Date }
): Promise<ActiveSession | null> {
  if (!token || token.length > 128) return null;
  const id = hashToken(token);
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, options.now)))
    .limit(1);
  if (!row) return null;

  let renewedUntil: Date | null = null;
  if (options.now.getTime() - row.session.lastSeenAt.getTime() > HOUR) {
    renewedUntil = new Date(options.now.getTime() + options.ttlDays * DAY);
    await db
      .update(sessions)
      .set({ lastSeenAt: options.now, expiresAt: renewedUntil })
      .where(eq(sessions.id, id));
  }
  return { sessionId: id, user: row.user, renewedUntil };
}

export async function deleteSession(db: Db, sessionId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

/** Sign every other device out (after a password change, or on request). */
export async function deleteOtherSessions(
  db: Db,
  userId: string,
  keepSessionId: string
): Promise<number> {
  const removed = await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), ne(sessions.id, keepSessionId)))
    .returning({ id: sessions.id });
  return removed.length;
}

export async function deleteExpiredSessions(db: Db, now: Date): Promise<void> {
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
}
