/**
 * /api/records, /api/tasks, /api/evaluations — one note and what hangs off it:
 * its to-do list, its saved copies, its reviews.
 */
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { KIND_IDS, LIMITS } from '../../shared/kinds.js';
import { contentHash, locatePassage, normalizeText } from '../../shared/text.js';
import type {
  ApplyRewriteResult,
  EvalEvent,
  RecordDetail,
  RevisionDTO
} from '../../shared/types.js';
import type { Db } from '../db/client.js';
import {
  aiEvaluations,
  recordRevisions,
  recordTasks,
  records,
  workspaces,
  type EvaluationRow,
  type RecordRow,
  type TaskRow,
  type UserRow
} from '../db/schema.js';
import { ownedRecord, readBody, type AppEnv, type Deps } from '../http.js';
import { toEvaluation, toRecord, toRevisionMeta, toTask } from '../lib/dto.js';
import { AppError, notFound } from '../lib/errors.js';
import { newId } from '../lib/ids.js';
import {
  assertCanReview,
  historyOf,
  latestEvaluation,
  runRecheck,
  runReview,
  type ReviewDeps
} from '../services/review.js';

const patchSchema = z.object({
  kind: z.enum(KIND_IDS).optional(),
  title: z.string().max(LIMITS.title, `Tiêu đề dài tối đa ${LIMITS.title} ký tự.`).optional(),
  content: z
    .string()
    .max(LIMITS.content, `Ghi chép dài tối đa ${LIMITS.content.toLocaleString('vi-VN')} ký tự.`)
    .optional(),
  pinned: z.boolean().optional()
});

const taskText = z
  .string({ error: 'Bạn viết việc cần làm nhé.' })
  .trim()
  .min(1, 'Bạn viết việc cần làm nhé.')
  .max(LIMITS.task, `Mỗi việc dài tối đa ${LIMITS.task} ký tự.`);

const createTaskSchema = z.object({
  text: taskText.optional(),
  /** Adopt a suggested next step: both ids, and the text comes from the review. */
  evaluationId: z.string().max(64).optional(),
  stepId: z.string().max(64).optional()
});

const patchTaskSchema = z.object({ text: taskText.optional(), done: z.boolean().optional() });

const reviewSchema = z.discriminatedUnion('scope', [
  z.object({ scope: z.literal('full') }),
  z.object({ scope: z.literal('criterion'), criterionId: z.string().min(1).max(40) })
]);

async function ownedTask(db: Db, user: UserRow, id: string): Promise<TaskRow> {
  const [row] = await db
    .select({ task: recordTasks })
    .from(recordTasks)
    .innerJoin(workspaces, eq(workspaces.id, recordTasks.workspaceId))
    .where(and(eq(recordTasks.id, id), eq(workspaces.ownerId, user.id)))
    .limit(1);
  if (!row) throw notFound('Việc này');
  return row.task;
}

async function ownedEvaluation(
  db: Db,
  user: UserRow,
  id: string
): Promise<{ evaluation: EvaluationRow; record: RecordRow }> {
  const [row] = await db
    .select({ evaluation: aiEvaluations, record: records })
    .from(aiEvaluations)
    .innerJoin(records, eq(records.id, aiEvaluations.recordId))
    .innerJoin(workspaces, eq(workspaces.id, aiEvaluations.workspaceId))
    .where(and(eq(aiEvaluations.id, id), eq(workspaces.ownerId, user.id)))
    .limit(1);
  if (!row) throw notFound('Nhận xét này');
  return row;
}

export async function recordDetail(db: Db, record: RecordRow): Promise<RecordDetail> {
  const [tasks, evaluation, history, revisions] = await Promise.all([
    db
      .select()
      .from(recordTasks)
      .where(eq(recordTasks.recordId, record.id))
      .orderBy(asc(recordTasks.createdAt)),
    latestEvaluation(db, record.id),
    historyOf(db, record.id),
    db
      .select({
        id: recordRevisions.id,
        reason: recordRevisions.reason,
        createdAt: recordRevisions.createdAt
      })
      .from(recordRevisions)
      .where(eq(recordRevisions.recordId, record.id))
      .orderBy(desc(recordRevisions.createdAt))
      .limit(20)
  ]);
  return {
    record: toRecord(record),
    tasks: tasks.map((t) => toTask(t)),
    evaluation: evaluation ? toEvaluation(evaluation) : null,
    history,
    revisions: revisions.map(toRevisionMeta)
  };
}

export function recordRoutes(deps: Deps) {
  const app = new Hono<AppEnv>();
  const { db } = deps;
  const reviewDeps: ReviewDeps = {
    db,
    gateway: deps.gateway,
    now: deps.now,
    hourlyLimit: deps.env.ai.hourlyLimit
  };
  // Reviews in flight per account. The hourly limit counts finished reviews,
  // so without this a burst of parallel requests could slip past it.
  const inFlight = new Map<string, number>();
  const MAX_PARALLEL_REVIEWS = 2;

  // ---------- Notes ----------

  app.get('/records/:id', async (c) => {
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));
    return c.json(await recordDetail(db, record));
  });

  app.patch('/records/:id', async (c) => {
    const body = await readBody(c, patchSchema);
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));
    const title = body.title === undefined ? record.title : normalizeText(body.title);
    const content =
      body.content === undefined ? record.content : body.content.replace(/\r\n?/g, '\n');
    const kind = body.kind ?? record.kind;
    const textChanged =
      title !== record.title || content !== record.content || kind !== record.kind;
    const [row] = await db
      .update(records)
      .set({
        kind,
        title,
        content,
        contentHash: contentHash(title, content),
        pinned: body.pinned ?? record.pinned,
        // Pinning is filing, not writing: it must not reshuffle "recently edited".
        updatedAt: textChanged ? deps.now() : record.updatedAt
      })
      .where(eq(records.id, record.id))
      .returning();
    return c.json(toRecord(row ?? record));
  });

  app.delete('/records/:id', async (c) => {
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));
    await db.delete(records).where(eq(records.id, record.id));
    return c.body(null, 204);
  });

  // ---------- Saved copies ----------

  app.get('/records/:id/revisions/:rid', async (c) => {
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));
    const [row] = await db
      .select()
      .from(recordRevisions)
      .where(
        and(eq(recordRevisions.id, c.req.param('rid')), eq(recordRevisions.recordId, record.id))
      )
      .limit(1);
    if (!row) throw notFound('Bản lưu này');
    const revision: RevisionDTO = {
      ...toRevisionMeta(row),
      title: row.title,
      content: row.content
    };
    return c.json(revision);
  });

  /** Put a saved copy back. The text being replaced is itself saved first. */
  app.post('/records/:id/revisions/:rid/restore', async (c) => {
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));
    const rid = c.req.param('rid');
    const result = await db.transaction(async (tx) => {
      const [revision] = await tx
        .select()
        .from(recordRevisions)
        .where(and(eq(recordRevisions.id, rid), eq(recordRevisions.recordId, record.id)))
        .limit(1);
      if (!revision) throw notFound('Bản lưu này');
      await tx.insert(recordRevisions).values({
        id: newId('rev'),
        recordId: record.id,
        title: record.title,
        content: record.content,
        reason: 'restore',
        createdAt: deps.now()
      });
      const [updated] = await tx
        .update(records)
        .set({
          title: revision.title,
          content: revision.content,
          contentHash: contentHash(revision.title, revision.content),
          updatedAt: deps.now()
        })
        .where(eq(records.id, record.id))
        .returning();
      // A rewrite that has been undone can be applied again.
      const reviews = await tx
        .select()
        .from(aiEvaluations)
        .where(eq(aiEvaluations.recordId, record.id));
      for (const review of reviews) {
        if (!review.rewrites.some((r) => r.revisionId === rid)) continue;
        await tx
          .update(aiEvaluations)
          .set({
            rewrites: review.rewrites.map((r) =>
              r.revisionId === rid ? { ...r, appliedAt: null, revisionId: null } : r
            )
          })
          .where(eq(aiEvaluations.id, review.id));
      }
      return updated ?? record;
    });
    return c.json(await recordDetail(db, result));
  });

  // ---------- To-do list ----------

  app.post('/records/:id/tasks', async (c) => {
    const body = await readBody(c, createTaskSchema);
    const record = await ownedRecord(db, c.get('user'), c.req.param('id'));

    if (body.evaluationId && body.stepId) {
      const { evaluationId, stepId } = body;
      const result = await db.transaction(async (tx) => {
        const [review] = await tx
          .select()
          .from(aiEvaluations)
          .where(and(eq(aiEvaluations.id, evaluationId), eq(aiEvaluations.recordId, record.id)))
          .limit(1);
        const step = review?.nextSteps.find((s) => s.id === stepId);
        if (!review || !step) throw notFound('Gợi ý này');
        if (step.taskId) {
          const [existing] = await tx
            .select()
            .from(recordTasks)
            .where(eq(recordTasks.id, step.taskId))
            .limit(1);
          if (existing) return { task: existing, review };
        }
        const [task] = await tx
          .insert(recordTasks)
          .values({
            id: newId('task'),
            recordId: record.id,
            workspaceId: record.workspaceId,
            text: step.text.slice(0, LIMITS.task),
            source: 'ai',
            evaluationId: review.id,
            createdAt: deps.now()
          })
          .returning();
        if (!task) throw new Error('Task insert returned no row');
        const [updated] = await tx
          .update(aiEvaluations)
          .set({
            nextSteps: review.nextSteps.map((s) =>
              s.id === stepId ? { ...s, taskId: task.id } : s
            )
          })
          .where(eq(aiEvaluations.id, review.id))
          .returning();
        return { task, review: updated ?? review };
      });
      return c.json(
        { task: toTask(result.task), evaluation: toEvaluation(result.review) },
        201
      );
    }

    if (!body.text) {
      throw new AppError(422, 'invalid_input', 'Bạn viết việc cần làm nhé.', {
        fields: { text: 'Bạn viết việc cần làm nhé.' }
      });
    }
    const [task] = await db
      .insert(recordTasks)
      .values({
        id: newId('task'),
        recordId: record.id,
        workspaceId: record.workspaceId,
        text: body.text,
        source: 'manual',
        createdAt: deps.now()
      })
      .returning();
    if (!task) throw new Error('Task insert returned no row');
    return c.json({ task: toTask(task), evaluation: null }, 201);
  });

  app.patch('/tasks/:tid', async (c) => {
    const body = await readBody(c, patchTaskSchema);
    const task = await ownedTask(db, c.get('user'), c.req.param('tid'));
    const done = body.done ?? task.done;
    const [row] = await db
      .update(recordTasks)
      .set({
        text: body.text ?? task.text,
        done,
        doneAt: done ? (task.doneAt ?? deps.now()) : null
      })
      .where(eq(recordTasks.id, task.id))
      .returning();
    return c.json(toTask(row ?? task));
  });

  app.delete('/tasks/:tid', async (c) => {
    const task = await ownedTask(db, c.get('user'), c.req.param('tid'));
    await db.transaction(async (tx) => {
      await tx.delete(recordTasks).where(eq(recordTasks.id, task.id));
      // The suggestion this came from can be added again.
      const reviews = await tx
        .select()
        .from(aiEvaluations)
        .where(eq(aiEvaluations.recordId, task.recordId));
      for (const review of reviews) {
        if (!review.nextSteps.some((s) => s.taskId === task.id)) continue;
        await tx
          .update(aiEvaluations)
          .set({
            nextSteps: review.nextSteps.map((s) =>
              s.taskId === task.id ? { ...s, taskId: null } : s
            )
          })
          .where(eq(aiEvaluations.id, review.id));
      }
    });
    return c.body(null, 204);
  });

  // ---------- Reviews ----------

  /**
   * Start a review. Problems known up front answer with a normal JSON error;
   * once the stream is open, everything — progress, the result, a failure —
   * arrives as server-sent events.
   */
  app.post('/records/:id/evaluations', async (c) => {
    const body = await readBody(c, reviewSchema);
    const user = c.get('user');
    const record = await ownedRecord(db, user, c.req.param('id'));
    await assertCanReview(reviewDeps, user, record);
    if ((inFlight.get(user.id) ?? 0) >= MAX_PARALLEL_REVIEWS) {
      throw new AppError(
        429,
        'ai_busy',
        'Blooom đang nhận xét ghi chép khác của bạn. Chờ lượt đó xong rồi thử lại nhé.'
      );
    }

    let events: AsyncGenerator<EvalEvent, void, void>;
    const controller = new AbortController();
    if (body.scope === 'criterion') {
      const parent = await latestEvaluation(db, record.id);
      if (!parent) {
        throw new AppError(
          409,
          'no_review_yet',
          'Ghi chép này chưa có nhận xét nào để xem lại từng phần.'
        );
      }
      events = runRecheck(reviewDeps, {
        user,
        record,
        parent,
        criterionId: body.criterionId,
        signal: controller.signal
      });
    } else {
      events = runReview(reviewDeps, { user, record, signal: controller.signal });
    }

    c.header('X-Accel-Buffering', 'no');
    c.header('Cache-Control', 'no-cache, no-transform');
    inFlight.set(user.id, (inFlight.get(user.id) ?? 0) + 1);
    return streamSSE(c, async (stream) => {
      stream.onAbort(() => controller.abort());
      try {
        for await (const event of events) {
          await stream.writeSSE({ event: event.type, data: JSON.stringify(event) });
        }
      } finally {
        controller.abort();
        const left = (inFlight.get(user.id) ?? 1) - 1;
        if (left > 0) inFlight.set(user.id, left);
        else inFlight.delete(user.id);
      }
    });
  });

  /** Replace the quoted passage with the suggested one; the old text is saved. */
  app.post('/evaluations/:eid/rewrites/:rwid/apply', async (c) => {
    const user = c.get('user');
    const { evaluation, record } = await ownedEvaluation(db, user, c.req.param('eid'));
    const rewriteId = c.req.param('rwid');
    const rewrite = evaluation.rewrites.find((r) => r.id === rewriteId);
    if (!rewrite) throw notFound('Gợi ý này');
    if (rewrite.appliedAt) {
      throw new AppError(409, 'already_applied', 'Gợi ý này đã được áp dụng rồi.');
    }
    const located = locatePassage(record.content, rewrite.before);
    if (!located) {
      throw new AppError(
        409,
        'passage_changed',
        'Câu này đã được sửa khác đi nên không thay tự động được. Bạn nhận xét lại để có gợi ý mới nhé.'
      );
    }
    const content =
      record.content.slice(0, located.start) +
      rewrite.after +
      record.content.slice(located.end);
    if (content.length > LIMITS.content) {
      throw new AppError(
        413,
        'too_long',
        'Áp dụng gợi ý này sẽ làm ghi chép dài quá giới hạn.'
      );
    }

    const now = deps.now();
    const result = await db.transaction(async (tx) => {
      const [revision] = await tx
        .insert(recordRevisions)
        .values({
          id: newId('rev'),
          recordId: record.id,
          title: record.title,
          content: record.content,
          reason: 'ai-rewrite',
          evaluationId: evaluation.id,
          createdAt: now
        })
        .returning();
      if (!revision) throw new Error('Revision insert returned no row');
      const [updatedRecord] = await tx
        .update(records)
        .set({ content, contentHash: contentHash(record.title, content), updatedAt: now })
        .where(eq(records.id, record.id))
        .returning();
      const [updatedReview] = await tx
        .update(aiEvaluations)
        .set({
          rewrites: evaluation.rewrites.map((r) =>
            r.id === rewriteId
              ? { ...r, appliedAt: now.toISOString(), revisionId: revision.id }
              : r
          )
        })
        .where(eq(aiEvaluations.id, evaluation.id))
        .returning();
      return { revision, record: updatedRecord ?? record, review: updatedReview ?? evaluation };
    });

    const payload: ApplyRewriteResult = {
      record: toRecord(result.record),
      evaluation: toEvaluation(result.review),
      revision: toRevisionMeta(result.revision)
    };
    return c.json(payload);
  });

  return app;
}
