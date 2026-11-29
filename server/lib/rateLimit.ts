/**
 * Fixed-window counters kept in the database, so the limit holds across
 * several server instances and across restarts. One statement both counts
 * the hit and starts a fresh window when the old one has run out.
 */
import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';

export interface RateLimitResult {
  allowed: boolean;
  /** When the current window ends and the count starts again. */
  resetAt: Date;
}

export async function hitRateLimit(
  db: Db,
  key: string,
  limit: number,
  windowSeconds: number,
  now: Date
): Promise<RateLimitResult> {
  const nowIso = now.toISOString();
  const cutoffIso = new Date(now.getTime() - windowSeconds * 1000).toISOString();
  const result = await db.execute(sql`
    insert into rate_limits (key, count, window_start)
    values (${key}, 1, ${nowIso}::timestamptz)
    on conflict (key) do update set
      count = case
        when rate_limits.window_start <= ${cutoffIso}::timestamptz then 1
        else rate_limits.count + 1
      end,
      window_start = case
        when rate_limits.window_start <= ${cutoffIso}::timestamptz then ${nowIso}::timestamptz
        else rate_limits.window_start
      end
    returning count, window_start
  `);
  const row = result.rows[0] as { count: number; window_start: string | Date } | undefined;
  const count = Number(row?.count ?? 1);
  const start = row ? new Date(row.window_start) : now;
  return {
    allowed: count <= limit,
    resetAt: new Date(start.getTime() + windowSeconds * 1000)
  };
}

/** Counters whose window closed long ago are only dead rows. */
export async function sweepRateLimits(db: Db, now: Date): Promise<void> {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  await db.execute(sql`delete from rate_limits where window_start < ${cutoff}::timestamptz`);
}

export async function clearRateLimit(db: Db, key: string): Promise<void> {
  await db.execute(sql`delete from rate_limits where key = ${key}`);
}
