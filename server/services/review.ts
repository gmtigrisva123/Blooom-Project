/**
 * Running a review end to end: ask the gateway, turn the stream into events
 * the workspace can draw, check the finished answer, store it, log the call.
 *
 * The three stages the person sees are real, not a timer:
 *   reading  — the request is with the model and nothing has come back yet
 *   weighing — criterion scores are arriving
 *   writing  — the summary and the lists are arriving
 * They follow the order the prompt asks the JSON to be written in.
 */
import { and, asc, count, desc, eq, gt } from 'drizzle-orm';
import { criterionOf, kindOf, LIMITS } from '../../shared/kinds.js';
import { overallScore } from '../../shared/score.js';
import { contentHash, locatePassage } from '../../shared/text.js';
import type {
  ApiError,
  EvalEvent,
  EvalStage,
  EvaluationPoint,
  NextStep,
  PartialEvaluation
} from '../../shared/types.js';
import type { Db } from '../db/client.js';
import {
  aiEvaluations,
  usageLogs,
  type EvaluationRow,
  type RecordRow,
  type UserRow
} from '../db/schema.js';
import { toEvaluation, toPoint } from '../lib/dto.js';
import { AppError } from '../lib/errors.js';
import { newId } from '../lib/ids.js';
import { GatewayError, type AiGateway, type ChatMessage, type ChatMeta } from './aiGateway.js';
import {
  finalizeRecheck,
  finalizeReview,
  InvalidModelOutput,
  readPartial,
  readPartialRecheck
} from './evaluation.js';
import { jsonCandidate, parsePartialJson } from './partialJson.js';
import { recheckMessages, repairMessages, reviewMessages } from './prompts.js';

export interface ReviewDeps {
  db: Db;
  gateway: AiGateway;
  now: () => Date;
  hourlyLimit: number;
}

const EMPTY: PartialEvaluation = {
  criteria: [],
  summary: '',
  strengths: [],
  gaps: [],
  nextSteps: [],
  rewrites: []
};

/** Gateway failures, said the way a person would want to hear them. */
export function gatewayErrorToApi(error: GatewayError, now: Date): ApiError {
  const safe = 'Ghi chép của bạn vẫn được lưu nguyên.';
  switch (error.code) {
    case 'not_configured':
    case 'unauthorized':
      return {
        code: 'ai_off',
        message:
          'Phần nhận xét bằng AI chưa được bật ở đây. Bạn vẫn viết và lưu ghi chép bình thường.'
      };
    case 'rate_limited': {
      const retryAt = new Date(now.getTime() + (error.retryAfterMs ?? 60_000));
      return {
        code: 'ai_paused',
        message: `AI đang tạm nghỉ vì lượt dùng lúc này đã hết. ${safe} Bạn thử lại sau ít phút nhé.`,
        retryAt: retryAt.toISOString()
      };
    }
    case 'too_large':
      return {
        code: 'too_long',
        message:
          'Ghi chép này hơi dài để đọc trong một lượt. Bạn thử rút gọn hoặc tách làm hai nhé.'
      };
    default:
      return {
        code: 'ai_unavailable',
        message: `Chưa kết nối được với AI. ${safe} Bạn bấm thử lại sau một lát nhé.`
      };
  }
}

const GARBLED: ApiError = {
  code: 'ai_garbled',
  message: 'Lần này AI trả lời chưa rõ ràng. Bạn bấm nhận xét lại giúp mình nhé.'
};

export async function reviewsThisHour(db: Db, userId: string, now: Date): Promise<number> {
  const since = new Date(now.getTime() - 60 * 60 * 1000);
  const [row] = await db
    .select({ n: count() })
    .from(usageLogs)
    .where(
      and(
        eq(usageLogs.userId, userId),
        eq(usageLogs.status, 'ok'),
        gt(usageLogs.createdAt, since)
      )
    );
  return row?.n ?? 0;
}

/** Checks that must pass before a stream is opened; they answer with a status code. */
export async function assertCanReview(
  deps: ReviewDeps,
  user: UserRow,
  record: RecordRow
): Promise<void> {
  if (record.content.trim().length < LIMITS.minContentForReview) {
    throw new AppError(
      422,
      'too_short',
      'Ghi chép còn ngắn quá nên chưa có gì để nhận xét. Bạn viết thêm vài câu nữa nhé.'
    );
  }
  if (!deps.gateway.configured) {
    throw new AppError(
      503,
      'ai_off',
      'Phần nhận xét bằng AI chưa được bật ở đây. Bạn vẫn viết và lưu ghi chép bình thường.'
    );
  }
  const used = await reviewsThisHour(deps.db, user.id, deps.now());
  if (used >= deps.hourlyLimit) {
    const [oldest] = await deps.db
      .select({ at: usageLogs.createdAt })
      .from(usageLogs)
      .where(
        and(
          eq(usageLogs.userId, user.id),
          eq(usageLogs.status, 'ok'),
          gt(usageLogs.createdAt, new Date(deps.now().getTime() - 60 * 60 * 1000))
        )
      )
      .orderBy(asc(usageLogs.createdAt))
      .limit(1);
    const retryAt = new Date((oldest?.at ?? deps.now()).getTime() + 60 * 60 * 1000);
    throw new AppError(
      429,
      'ai_limit',
      `Bạn đã dùng hết ${deps.hourlyLimit} lượt nhận xét của giờ này. Nghỉ tay một chút rồi quay lại nhé.`,
      { retryAt }
    );
  }
}

export async function historyOf(db: Db, recordId: string): Promise<EvaluationPoint[]> {
  const rows = await db
    .select({
      id: aiEvaluations.id,
      score: aiEvaluations.score,
      scope: aiEvaluations.scope,
      createdAt: aiEvaluations.createdAt
    })
    .from(aiEvaluations)
    .where(eq(aiEvaluations.recordId, recordId))
    .orderBy(desc(aiEvaluations.createdAt))
    .limit(24);
  return rows.reverse().map(toPoint);
}

export async function latestEvaluation(
  db: Db,
  recordId: string
): Promise<EvaluationRow | null> {
  const [row] = await db
    .select()
    .from(aiEvaluations)
    .where(eq(aiEvaluations.recordId, recordId))
    .orderBy(desc(aiEvaluations.createdAt))
    .limit(1);
  return row ?? null;
}

interface CallLog {
  action: 'ai.review' | 'ai.recheck';
  user: UserRow;
  record: RecordRow;
  startedAt: number;
}

async function logCall(
  deps: ReviewDeps,
  call: CallLog,
  outcome:
    | { status: 'ok'; meta: ChatMeta; evaluationId: string; extraAttempts: number }
    | { status: 'error'; code: string; attempts: number }
): Promise<void> {
  const base = {
    id: newId('log'),
    userId: call.user.id,
    workspaceId: call.record.workspaceId,
    recordId: call.record.id,
    action: call.action,
    latencyMs: deps.now().getTime() - call.startedAt,
    createdAt: deps.now()
  };
  try {
    if (outcome.status === 'ok') {
      await deps.db.insert(usageLogs).values({
        ...base,
        status: 'ok',
        evaluationId: outcome.evaluationId,
        model: outcome.meta.model,
        routedVia: outcome.meta.routedVia,
        attempts: outcome.meta.attempts + outcome.extraAttempts,
        fallbackHops: outcome.meta.fallbackHops,
        promptTokens: outcome.meta.promptTokens,
        completionTokens: outcome.meta.completionTokens
      });
    } else {
      await deps.db.insert(usageLogs).values({
        ...base,
        status: 'error',
        errorCode: outcome.code,
        attempts: outcome.attempts
      });
    }
  } catch (error) {
    // The audit trail must never be the reason a review fails.
    console.error('[usage] could not write usage log:', error);
  }
}

type Emit<T> = { stage?: EvalStage; partial?: PartialEvaluation; waiting?: number; value?: T };

/**
 * Drive one streamed JSON answer to completion. `read` turns the object so
 * far into what to show; `finish` turns the complete object into the result
 * or throws InvalidModelOutput, in which case the model is asked once more.
 */
async function* streamJson<T>(
  deps: ReviewDeps,
  options: {
    messages: ChatMessage[];
    maxTokens: number;
    signal: AbortSignal;
    read: (raw: unknown) => { stage: EvalStage; partial: PartialEvaluation };
    finish: (raw: unknown) => T;
  }
): AsyncGenerator<Emit<T>, { result: T; meta: ChatMeta; extraAttempts: number }, void> {
  let text = '';
  let meta: ChatMeta | undefined;
  let stage: EvalStage = 'reading';
  let lastSent = '';
  yield { stage };

  for await (const event of deps.gateway.stream({
    messages: options.messages,
    maxTokens: options.maxTokens,
    temperature: 0.4,
    json: true,
    signal: options.signal
  })) {
    if (event.type === 'end') {
      meta = event.meta;
      break;
    }
    if (event.type === 'wait') {
      yield { waiting: Math.max(1, Math.round(event.ms / 1000)) };
      continue;
    }
    if (event.type === 'reset') {
      text = '';
      lastSent = '';
      stage = 'reading';
      yield { stage, partial: EMPTY };
      continue;
    }
    text += event.text;
    const seen = options.read(parsePartialJson(jsonCandidate(text)));
    if (seen.stage !== stage) {
      stage = seen.stage;
      yield { stage };
    }
    const serialized = JSON.stringify(seen.partial);
    if (serialized !== lastSent) {
      lastSent = serialized;
      yield { partial: seen.partial };
    }
  }
  if (!meta) throw new GatewayError('upstream_error', 'Stream ended without a result');

  try {
    return {
      result: options.finish(parsePartialJson(jsonCandidate(text))),
      meta,
      extraAttempts: 0
    };
  } catch (error) {
    if (!(error instanceof InvalidModelOutput)) throw error;
  }
  // One calm second try, showing the model its own answer and what was wrong.
  const repaired = await deps.gateway.complete({
    messages: repairMessages(options.messages, text),
    maxTokens: options.maxTokens,
    temperature: 0.2,
    json: true,
    signal: options.signal
  });
  const result = options.finish(parsePartialJson(jsonCandidate(repaired.text)));
  return { result, meta: repaired.meta, extraAttempts: meta.attempts };
}

function stageOf(partial: PartialEvaluation): EvalStage {
  if (
    partial.summary ||
    partial.strengths.length ||
    partial.gaps.length ||
    partial.nextSteps.length
  ) {
    return 'writing';
  }
  return partial.criteria.length ? 'weighing' : 'reading';
}

async function* guarded(
  deps: ReviewDeps,
  call: CallLog,
  body: () => AsyncGenerator<EvalEvent, void, void>
): AsyncGenerator<EvalEvent, void, void> {
  try {
    yield* body();
  } catch (error) {
    if (error instanceof GatewayError) {
      if (error.code === 'aborted') return; // the person left; nothing to report
      console.error(`[ai] ${call.action} failed: ${error.code} — ${error.message}`);
      await logCall(deps, call, {
        status: 'error',
        code: error.code,
        attempts: error.attempts
      });
      yield { type: 'error', error: gatewayErrorToApi(error, deps.now()) };
      return;
    }
    if (error instanceof InvalidModelOutput) {
      console.error(`[ai] ${call.action} unreadable: ${error.message}`);
      await logCall(deps, call, { status: 'error', code: 'invalid_output', attempts: 2 });
      yield { type: 'error', error: GARBLED };
      return;
    }
    if (error instanceof AppError) {
      yield { type: 'error', error: error.toBody() };
      return;
    }
    console.error(`[ai] ${call.action} crashed:`, error);
    yield {
      type: 'error',
      error: {
        code: 'internal',
        message: 'Có trục trặc khi lưu nhận xét. Bạn thử lại giúp mình nhé.'
      }
    };
  }
}

/** A full review of a note. */
export function runReview(
  deps: ReviewDeps,
  ctx: { user: UserRow; record: RecordRow; signal: AbortSignal }
): AsyncGenerator<EvalEvent, void, void> {
  const { user, record, signal } = ctx;
  const call: CallLog = { action: 'ai.review', user, record, startedAt: deps.now().getTime() };
  const hash = contentHash(record.title, record.content);

  return guarded(deps, call, async function* () {
    const run = streamJson(deps, {
      messages: reviewMessages(record),
      maxTokens: 1100,
      signal,
      read: (raw) => {
        const partial = readPartial(raw, record.kind);
        // Hide a suggested rewrite until its quote is known to be in the note.
        partial.rewrites = partial.rewrites.filter(
          (r) => locatePassage(record.content, r.before) !== null
        );
        return { stage: stageOf(partial), partial };
      },
      finish: (raw) => finalizeReview(raw, { kind: record.kind, content: record.content, hash })
    });

    let step = await run.next();
    while (!step.done) {
      const emit = step.value;
      if (emit.stage) yield { type: 'stage', stage: emit.stage };
      if (emit.partial) yield { type: 'partial', data: emit.partial };
      if (emit.waiting) yield { type: 'waiting', seconds: emit.waiting };
      step = await run.next();
    }
    const { result, meta, extraAttempts } = step.value;

    const [row] = await deps.db
      .insert(aiEvaluations)
      .values({
        id: newId('eval'),
        recordId: record.id,
        workspaceId: record.workspaceId,
        userId: user.id,
        scope: 'full',
        contentHash: hash,
        routedVia: meta.routedVia,
        createdAt: deps.now(),
        ...result
      })
      .returning();
    if (!row) throw new Error('Evaluation insert returned no row');
    await logCall(deps, call, { status: 'ok', meta, evaluationId: row.id, extraAttempts });
    yield {
      type: 'done',
      evaluation: toEvaluation(row),
      history: await historyOf(deps.db, record.id)
    };
  });
}

/**
 * Weigh one criterion again against the note as it is now. The result is
 * stored as a complete new review derived from the latest one, so "the
 * newest review" is always whole.
 */
export function runRecheck(
  deps: ReviewDeps,
  ctx: {
    user: UserRow;
    record: RecordRow;
    parent: EvaluationRow;
    criterionId: string;
    signal: AbortSignal;
  }
): AsyncGenerator<EvalEvent, void, void> {
  const { user, record, parent, criterionId, signal } = ctx;
  const call: CallLog = { action: 'ai.recheck', user, record, startedAt: deps.now().getTime() };
  const criterion = criterionOf(record.kind, criterionId);
  const hash = contentHash(record.title, record.content);

  return guarded(deps, call, async function* () {
    if (!criterion) {
      throw new AppError(
        422,
        'invalid_input',
        'Tiêu chí này không thuộc loại ghi chép đang mở.'
      );
    }
    const previous = parent.criteria.find((c) => c.id === criterionId);
    const run = streamJson(deps, {
      messages: recheckMessages({
        kind: record.kind,
        title: record.title,
        content: record.content,
        criterion,
        previous
      }),
      maxTokens: 400,
      signal,
      read: (raw) => {
        const seen = readPartialRecheck(raw);
        const stage: EvalStage = seen.note
          ? 'writing'
          : seen.score !== null
            ? 'weighing'
            : 'reading';
        return {
          stage,
          partial: {
            ...EMPTY,
            criteria: [{ id: criterionId, score: seen.score, note: seen.note }]
          }
        };
      },
      finish: finalizeRecheck
    });

    let step = await run.next();
    while (!step.done) {
      const emit = step.value;
      if (emit.stage) yield { type: 'stage', stage: emit.stage };
      if (emit.partial) yield { type: 'partial', data: emit.partial };
      if (emit.waiting) yield { type: 'waiting', seconds: emit.waiting };
      step = await run.next();
    }
    const { result, meta, extraAttempts } = step.value;

    const order = kindOf(record.kind).criteria.map((c) => c.id);
    const criteria = order.map((id) => {
      if (id === criterionId) return { id, score: result.score, note: result.note, hash };
      const kept = parent.criteria.find((c) => c.id === id);
      if (!kept) throw new InvalidModelOutput(`parent review has no criterion "${id}"`);
      return kept;
    });
    const known = new Set(parent.nextSteps.map((s) => s.text.toLowerCase()));
    const fresh: NextStep[] = result.steps
      .filter((text) => !known.has(text.toLowerCase()))
      .map((text) => ({ id: newId('step'), text, taskId: null }));
    // Every criterion now speaks about the current draft: the review is current.
    const allCurrent = criteria.every((c) => c.hash === hash);

    const [row] = await deps.db
      .insert(aiEvaluations)
      .values({
        id: newId('eval'),
        recordId: record.id,
        workspaceId: record.workspaceId,
        userId: user.id,
        scope: 'criterion',
        focus: criterionId,
        parentId: parent.id,
        contentHash: allCurrent ? hash : parent.contentHash,
        score: overallScore(criteria.map((c) => c.score)),
        summary: parent.summary,
        criteria,
        strengths: parent.strengths,
        gaps: parent.gaps,
        nextSteps: [...fresh, ...parent.nextSteps].slice(0, 6),
        rewrites: parent.rewrites,
        routedVia: meta.routedVia,
        createdAt: deps.now()
      })
      .returning();
    if (!row) throw new Error('Evaluation insert returned no row');
    await logCall(deps, call, { status: 'ok', meta, evaluationId: row.id, extraAttempts });
    yield {
      type: 'done',
      evaluation: toEvaluation(row),
      history: await historyOf(deps.db, record.id)
    };
  });
}
