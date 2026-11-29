/**
 * /api/workspaces — the places a person works in, and everything listed
 * inside one: notes, the to-do list, the overview.
 */
import { Hono } from 'hono';
import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { KIND_IDS, LIMITS, isKindId } from '../../shared/kinds.js';
import { contentHash, normalizeText } from '../../shared/text.js';
import type { OverviewDTO, RecordDetail, RecordSummary, TaskDTO } from '../../shared/types.js';
import { workspacesOf } from '../auth/accounts.js';
import type { Db } from '../db/client.js';
import { aiEvaluations, recordTasks, records, users, workspaces } from '../db/schema.js';
import { ownedWorkspace, readBody, type AppEnv, type Deps } from '../http.js';
import { toRecord, toSummary, toTask, toWorkspace } from '../lib/dto.js';
import { AppError } from '../lib/errors.js';
import { newId } from '../lib/ids.js';

const nameSchema = z.object({
  name: z
    .string({ error: 'Bạn đặt tên cho không gian nhé.' })
    .trim()
    .min(1, 'Bạn đặt tên cho không gian nhé.')
    .max(LIMITS.workspaceName, `Tên dài tối đa ${LIMITS.workspaceName} ký tự.`)
});

const createRecordSchema = z.object({
  kind: z.enum(KIND_IDS, { error: 'Bạn chọn loại ghi chép nhé.' }),
  title: z.string().max(LIMITS.title, `Tiêu đề dài tối đa ${LIMITS.title} ký tự.`).optional(),
  content: z
    .string()
    .max(LIMITS.content, `Ghi chép dài tối đa ${LIMITS.content.toLocaleString('vi-VN')} ký tự.`)
    .optional()
});

// Correlated sub-selects keep the list to one query however many notes there are.
// The outer column is written out in full: Drizzle drops the table prefix from
// `${records.id}` in a single-table query, and a bare "id" inside the
// sub-select would silently bind to the inner table instead.
const latestScore = sql<number | null>`(
  select e.score from ai_evaluations e
  where e.record_id = "records"."id" order by e.created_at desc limit 1
)`;
const latestHash = sql<string | null>`(
  select e.content_hash from ai_evaluations e
  where e.record_id = "records"."id" order by e.created_at desc limit 1
)`;
const openTaskCount = sql<number>`(
  select count(*)::int from record_tasks t
  where t.record_id = "records"."id" and not t.done
)`;

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (ch) => `\\${ch}`);

export async function listSummaries(
  db: Db,
  workspaceId: string,
  options: { q?: string | undefined; kind?: string | undefined; limit?: number } = {}
): Promise<RecordSummary[]> {
  const filters = [eq(records.workspaceId, workspaceId)];
  if (options.kind && isKindId(options.kind)) filters.push(eq(records.kind, options.kind));
  const q = options.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q.slice(0, 80))}%`;
    const match = or(ilike(records.title, pattern), ilike(records.content, pattern));
    if (match) filters.push(match);
  }
  const rows = await db
    .select({
      record: records,
      score: latestScore,
      reviewedHash: latestHash,
      openTasks: openTaskCount
    })
    .from(records)
    .where(and(...filters))
    .orderBy(desc(records.pinned), desc(records.updatedAt))
    .limit(options.limit ?? 300);
  return rows.map((row) =>
    toSummary(row.record, {
      score: row.score === null ? null : Number(row.score),
      reviewedHash: row.reviewedHash,
      openTasks: Number(row.openTasks)
    })
  );
}

export async function listTasks(
  db: Db,
  workspaceId: string,
  options: { openOnly: boolean; limit: number }
): Promise<TaskDTO[]> {
  const filters = [eq(recordTasks.workspaceId, workspaceId)];
  if (options.openOnly) filters.push(eq(recordTasks.done, false));
  const rows = await db
    .select({ task: recordTasks, title: records.title, kind: records.kind })
    .from(recordTasks)
    .innerJoin(records, eq(records.id, recordTasks.recordId))
    .where(and(...filters))
    .orderBy(asc(recordTasks.done), desc(recordTasks.createdAt))
    .limit(options.limit);
  return rows.map((row) => toTask(row.task, { title: row.title, kind: row.kind }));
}

export function workspaceRoutes(deps: Deps) {
  const app = new Hono<AppEnv>();
  const { db } = deps;

  app.get('/', async (c) => {
    const owned = await workspacesOf(db, c.get('user').id);
    return c.json(owned.map(toWorkspace));
  });

  app.post('/', async (c) => {
    const body = await readBody(c, nameSchema);
    const user = c.get('user');
    const owned = await workspacesOf(db, user.id);
    if (owned.length >= 12) {
      throw new AppError(
        409,
        'workspace_limit',
        'Bạn đã có 12 không gian rồi. Xoá bớt một cái để tạo mới nhé.'
      );
    }
    const [row] = await db
      .insert(workspaces)
      .values({
        id: newId('ws'),
        ownerId: user.id,
        name: body.name,
        createdAt: deps.now(),
        updatedAt: deps.now()
      })
      .returning();
    if (!row) throw new Error('Workspace insert returned no row');
    await db.update(users).set({ lastWorkspaceId: row.id }).where(eq(users.id, user.id));
    return c.json(toWorkspace(row), 201);
  });

  app.patch('/:wid', async (c) => {
    const body = await readBody(c, nameSchema);
    const workspace = await ownedWorkspace(db, c.get('user'), c.req.param('wid'));
    const [row] = await db
      .update(workspaces)
      .set({ name: body.name, updatedAt: deps.now() })
      .where(eq(workspaces.id, workspace.id))
      .returning();
    return c.json(toWorkspace(row ?? workspace));
  });

  app.delete('/:wid', async (c) => {
    const user = c.get('user');
    const workspace = await ownedWorkspace(db, user, c.req.param('wid'));
    const owned = await workspacesOf(db, user.id);
    if (owned.length <= 1) {
      throw new AppError(
        409,
        'last_workspace',
        'Đây là không gian duy nhất của bạn nên chưa xoá được. Tạo một không gian khác trước nhé.'
      );
    }
    await db.delete(workspaces).where(eq(workspaces.id, workspace.id));
    const next = owned.find((w) => w.id !== workspace.id);
    if (user.lastWorkspaceId === workspace.id && next) {
      await db.update(users).set({ lastWorkspaceId: next.id }).where(eq(users.id, user.id));
    }
    return c.json({ currentWorkspaceId: next?.id ?? null });
  });

  /** Remember which workspace to open next time. */
  app.post('/:wid/select', async (c) => {
    const user = c.get('user');
    const workspace = await ownedWorkspace(db, user, c.req.param('wid'));
    await db.update(users).set({ lastWorkspaceId: workspace.id }).where(eq(users.id, user.id));
    return c.body(null, 204);
  });

  app.get('/:wid/overview', async (c) => {
    const workspace = await ownedWorkspace(db, c.get('user'), c.req.param('wid'));
    const [recent, tasks, trendRows, recordCount, taskCounts, reviewCount] = await Promise.all([
      listSummaries(db, workspace.id, { limit: 6 }),
      listTasks(db, workspace.id, { openOnly: true, limit: 8 }),
      db
        .select({
          recordId: aiEvaluations.recordId,
          recordTitle: records.title,
          score: aiEvaluations.score,
          createdAt: aiEvaluations.createdAt
        })
        .from(aiEvaluations)
        .innerJoin(records, eq(records.id, aiEvaluations.recordId))
        .where(eq(aiEvaluations.workspaceId, workspace.id))
        .orderBy(desc(aiEvaluations.createdAt))
        .limit(24),
      db.select({ n: count() }).from(records).where(eq(records.workspaceId, workspace.id)),
      db
        .select({ done: recordTasks.done, n: count() })
        .from(recordTasks)
        .where(eq(recordTasks.workspaceId, workspace.id))
        .groupBy(recordTasks.done),
      db
        .select({ n: count() })
        .from(aiEvaluations)
        .where(eq(aiEvaluations.workspaceId, workspace.id))
    ]);
    const overview: OverviewDTO = {
      recent,
      tasks,
      trend: trendRows.reverse().map((row) => ({
        recordId: row.recordId,
        recordTitle: row.recordTitle,
        score: row.score,
        createdAt: row.createdAt.toISOString()
      })),
      counts: {
        records: recordCount[0]?.n ?? 0,
        openTasks: taskCounts.find((t) => !t.done)?.n ?? 0,
        doneTasks: taskCounts.find((t) => t.done)?.n ?? 0,
        reviews: reviewCount[0]?.n ?? 0
      }
    };
    return c.json(overview);
  });

  app.get('/:wid/records', async (c) => {
    const workspace = await ownedWorkspace(db, c.get('user'), c.req.param('wid'));
    return c.json(
      await listSummaries(db, workspace.id, { q: c.req.query('q'), kind: c.req.query('kind') })
    );
  });

  app.post('/:wid/records', async (c) => {
    const body = await readBody(c, createRecordSchema);
    const user = c.get('user');
    const workspace = await ownedWorkspace(db, user, c.req.param('wid'));
    const title = normalizeText(body.title ?? '');
    const content = (body.content ?? '').replace(/\r\n?/g, '\n');
    const [row] = await db
      .insert(records)
      .values({
        id: newId('rec'),
        workspaceId: workspace.id,
        authorId: user.id,
        kind: body.kind,
        title,
        content,
        contentHash: contentHash(title, content),
        createdAt: deps.now(),
        updatedAt: deps.now()
      })
      .returning();
    if (!row) throw new Error('Record insert returned no row');
    const detail: RecordDetail = {
      record: toRecord(row),
      tasks: [],
      evaluation: null,
      history: [],
      revisions: []
    };
    return c.json(detail, 201);
  });

  app.get('/:wid/tasks', async (c) => {
    const workspace = await ownedWorkspace(db, c.get('user'), c.req.param('wid'));
    return c.json(
      await listTasks(db, workspace.id, {
        openOnly: c.req.query('status') === 'open',
        limit: 300
      })
    );
  });

  return app;
}
