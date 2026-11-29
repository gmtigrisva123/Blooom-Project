/**
 * /api/account — the signed-in person's own settings, usage and data.
 * Leaving is as easy as joining: one request exports everything, one deletes it.
 */
import { Hono } from 'hono';
import { and, asc, count, eq, gte, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { LIMITS } from '../../shared/kinds.js';
import type { AccountExport, UsageDTO } from '../../shared/types.js';
import { workspacesOf } from '../auth/accounts.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { deleteOtherSessions } from '../auth/sessions.js';
import { aiEvaluations, recordTasks, records, usageLogs, users } from '../db/schema.js';
import { clearSessionCookie, readBody, type AppEnv, type Deps } from '../http.js';
import { toEvaluation, toRecord, toTask, toUser, toWorkspace } from '../lib/dto.js';
import { AppError, invalid } from '../lib/errors.js';
import { reviewsThisHour } from '../services/review.js';

const profileSchema = z.object({
  name: z
    .string({ error: 'Bạn muốn được gọi là gì?' })
    .trim()
    .min(1, 'Bạn muốn được gọi là gì?')
    .max(LIMITS.name, `Tên dài tối đa ${LIMITS.name} ký tự.`)
});

const passwordSchema = z.object({
  current: z.string().max(200).optional(),
  next: z
    .string({ error: 'Bạn nhập mật khẩu mới nhé.' })
    .min(8, 'Mật khẩu mới cần ít nhất 8 ký tự.')
    .max(200, 'Mật khẩu này dài quá.')
});

const deleteSchema = z.object({
  password: z.string().max(200).optional(),
  confirm: z.string().max(254).optional()
});

export function accountRoutes(deps: Deps) {
  const app = new Hono<AppEnv>();
  const { db, env } = deps;

  app.patch('/', async (c) => {
    const body = await readBody(c, profileSchema);
    const [user] = await db
      .update(users)
      .set({ name: body.name, updatedAt: deps.now() })
      .where(eq(users.id, c.get('user').id))
      .returning();
    if (!user) throw new AppError(404, 'not_found', 'Không tìm thấy tài khoản.');
    return c.json(toUser(user));
  });

  app.post('/password', async (c) => {
    const body = await readBody(c, passwordSchema);
    const user = c.get('user');
    if (user.passwordHash) {
      const ok = body.current ? await verifyPassword(body.current, user.passwordHash) : false;
      if (!ok) throw invalid({ current: 'Mật khẩu hiện tại chưa đúng.' });
    }
    const [updated] = await db
      .update(users)
      .set({
        passwordHash: await hashPassword(body.next, deps.passwordParams),
        updatedAt: deps.now()
      })
      .where(eq(users.id, user.id))
      .returning();
    // Whoever else was signed in with the old password is signed out now.
    await deleteOtherSessions(db, user.id, c.get('sessionId'));
    if (!updated) throw new AppError(404, 'not_found', 'Không tìm thấy tài khoản.');
    return c.json(toUser(updated));
  });

  app.post('/sessions/revoke-others', async (c) => {
    const removed = await deleteOtherSessions(db, c.get('user').id, c.get('sessionId'));
    return c.json({ removed });
  });

  app.get('/usage', async (c) => {
    const user = c.get('user');
    const now = deps.now();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const ok = and(eq(usageLogs.userId, user.id), eq(usageLogs.status, 'ok'));

    const [month] = await db
      .select({ n: count() })
      .from(usageLogs)
      .where(and(ok, gte(usageLogs.createdAt, monthStart)));
    const [total] = await db.select({ n: count() }).from(usageLogs).where(ok);

    const days = 14;
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    from.setUTCDate(from.getUTCDate() - (days - 1));
    const day = sql<string>`to_char(${usageLogs.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
    const perDay = await db
      .select({ date: day, n: count() })
      .from(usageLogs)
      .where(and(ok, gte(usageLogs.createdAt, from)))
      .groupBy(day);
    const byDate = new Map(perDay.map((row) => [row.date, row.n]));
    const daily: UsageDTO['daily'] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(from);
      d.setUTCDate(from.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      daily.push({ date: key, count: byDate.get(key) ?? 0 });
    }
    const usage: UsageDTO = {
      monthReviews: month?.n ?? 0,
      totalReviews: total?.n ?? 0,
      daily,
      hourly: { used: await reviewsThisHour(db, user.id, now), limit: env.ai.hourlyLimit }
    };
    return c.json(usage);
  });

  app.get('/export', async (c) => {
    const user = c.get('user');
    const owned = await workspacesOf(db, user.id);
    const ids = owned.map((w) => w.id);
    const [allRecords, allTasks, allEvaluations] = ids.length
      ? await Promise.all([
          db
            .select()
            .from(records)
            .where(inArray(records.workspaceId, ids))
            .orderBy(asc(records.createdAt)),
          db
            .select()
            .from(recordTasks)
            .where(inArray(recordTasks.workspaceId, ids))
            .orderBy(asc(recordTasks.createdAt)),
          db
            .select()
            .from(aiEvaluations)
            .where(inArray(aiEvaluations.workspaceId, ids))
            .orderBy(asc(aiEvaluations.createdAt))
        ])
      : [[], [], []];
    const payload: AccountExport = {
      exportedAt: deps.now().toISOString(),
      user: toUser(user),
      workspaces: owned.map((workspace) => ({
        ...toWorkspace(workspace),
        records: allRecords
          .filter((r) => r.workspaceId === workspace.id)
          .map((record) => ({
            ...toRecord(record),
            tasks: allTasks.filter((t) => t.recordId === record.id).map((t) => toTask(t)),
            evaluations: allEvaluations
              .filter((e) => e.recordId === record.id)
              .map(toEvaluation)
          }))
      }))
    };
    c.header('Cache-Control', 'no-store');
    c.header(
      'Content-Disposition',
      `attachment; filename="blooom-du-lieu-${deps.now().toISOString().slice(0, 10)}.json"`
    );
    return c.json(payload);
  });

  app.delete('/', async (c) => {
    const body = await readBody(c, deleteSchema);
    const user = c.get('user');
    if (user.passwordHash) {
      const ok = body.password ? await verifyPassword(body.password, user.passwordHash) : false;
      if (!ok) throw invalid({ password: 'Mật khẩu chưa đúng nên chưa xoá tài khoản.' });
    } else if (body.confirm?.trim().toLowerCase() !== user.email) {
      throw invalid({ confirm: 'Bạn gõ lại đúng email của mình để xác nhận nhé.' });
    }
    // Workspaces, notes, reviews, tasks, sessions and logs all cascade.
    await db.delete(users).where(eq(users.id, user.id));
    clearSessionCookie(c, env);
    return c.body(null, 204);
  });

  return app;
}
