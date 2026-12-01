/**
 * The database, as Drizzle sees it. The SQL that creates these tables lives
 * in ./migrations.ts; the two are kept in step by the integration tests,
 * which run every query path against a database built from the migrations.
 *
 * Ownership runs in one direction: user → workspaces → records → (tasks,
 * revisions, evaluations). Every child row is deleted with its parent, so
 * removing an account removes everything it ever wrote.
 */
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex
} from 'drizzle-orm/pg-core';
import type { KindId } from '../../shared/kinds.js';
import type {
  CriterionResult,
  EvaluationScope,
  NextStep,
  OAuthProviderId,
  Rewrite
} from '../../shared/types.js';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    /** Always stored trimmed and lower-cased. */
    email: text('email').notNull(),
    name: text('name').notNull(),
    /** Null for accounts that only ever signed in through OAuth. */
    passwordHash: text('password_hash'),
    /** The workspace the person last worked in; opened first next time. */
    lastWorkspaceId: text('last_workspace_id'),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow()
  },
  (t) => [uniqueIndex('users_email_key').on(t.email)]
);

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 of the cookie token. The token itself is never stored. */
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: at('created_at').notNull().defaultNow(),
    lastSeenAt: at('last_seen_at').notNull().defaultNow(),
    expiresAt: at('expires_at').notNull(),
    userAgent: text('user_agent')
  },
  (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expiry_idx').on(t.expiresAt)]
);

/**
 * One-time links to set a new password. Like sessions, only the SHA-256 of
 * the token is kept; the token itself exists only in the e-mail.
 */
export const passwordResets = pgTable(
  'password_resets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
    expiresAt: at('expires_at').notNull(),
    /** Set the moment the link is spent; a used link never works again. */
    usedAt: at('used_at')
  },
  (t) => [
    uniqueIndex('password_resets_token_key').on(t.tokenHash),
    index('password_resets_user_idx').on(t.userId)
  ]
);

export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    provider: text('provider').$type<OAuthProviderId>().notNull(),
    providerUserId: text('provider_user_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    createdAt: at('created_at').notNull().defaultNow()
  },
  (t) => [
    primaryKey({ columns: [t.provider, t.providerUserId] }),
    index('oauth_accounts_user_idx').on(t.userId)
  ]
);

export const workspaces = pgTable(
  'workspaces',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow()
  },
  (t) => [index('workspaces_owner_idx').on(t.ownerId, t.createdAt)]
);

/** A note: one plan, decision, worry or habit written by the person. */
export const records = pgTable(
  'records',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<KindId>().notNull(),
    title: text('title').notNull().default(''),
    content: text('content').notNull().default(''),
    /** Fingerprint of title + content (shared/text.ts#contentHash). */
    contentHash: text('content_hash').notNull(),
    pinned: boolean('pinned').notNull().default(false),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow()
  },
  (t) => [index('records_workspace_idx').on(t.workspaceId, t.updatedAt)]
);

/** A copy of a note taken just before something rewrote it. */
export const recordRevisions = pgTable(
  'record_revisions',
  {
    id: text('id').primaryKey(),
    recordId: text('record_id')
      .notNull()
      .references(() => records.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    content: text('content').notNull(),
    reason: text('reason').$type<'ai-rewrite' | 'restore'>().notNull(),
    evaluationId: text('evaluation_id'),
    createdAt: at('created_at').notNull().defaultNow()
  },
  (t) => [index('record_revisions_record_idx').on(t.recordId, t.createdAt)]
);

export const recordTasks = pgTable(
  'record_tasks',
  {
    id: text('id').primaryKey(),
    recordId: text('record_id')
      .notNull()
      .references(() => records.id, { onDelete: 'cascade' }),
    /** Repeated from the record so workspace-wide lists need no join to filter. */
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    done: boolean('done').notNull().default(false),
    doneAt: at('done_at'),
    source: text('source').$type<'ai' | 'manual'>().notNull().default('manual'),
    evaluationId: text('evaluation_id'),
    createdAt: at('created_at').notNull().defaultNow()
  },
  (t) => [
    index('record_tasks_record_idx').on(t.recordId, t.createdAt),
    index('record_tasks_workspace_idx').on(t.workspaceId, t.done, t.createdAt)
  ]
);

/**
 * One finished AI review of a note. Only completed reviews are stored; a
 * failed run leaves a usage_logs row and nothing here. A criterion re-check
 * is stored as a whole new review derived from its parent, so the newest row
 * is always a complete picture and the history is a simple list.
 */
export const aiEvaluations = pgTable(
  'ai_evaluations',
  {
    id: text('id').primaryKey(),
    recordId: text('record_id')
      .notNull()
      .references(() => records.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    scope: text('scope').$type<EvaluationScope>().notNull(),
    focus: text('focus'),
    parentId: text('parent_id'),
    /** Fingerprint of the note the review read. */
    contentHash: text('content_hash').notNull(),
    score: integer('score').notNull(),
    summary: text('summary').notNull(),
    criteria: jsonb('criteria').$type<CriterionResult[]>().notNull(),
    strengths: jsonb('strengths').$type<string[]>().notNull(),
    gaps: jsonb('gaps').$type<string[]>().notNull(),
    nextSteps: jsonb('next_steps').$type<NextStep[]>().notNull(),
    rewrites: jsonb('rewrites').$type<Rewrite[]>().notNull(),
    /** Which upstream model answered. Kept for operators, never shown. */
    routedVia: text('routed_via'),
    createdAt: at('created_at').notNull().defaultNow()
  },
  (t) => [
    index('ai_evaluations_record_idx').on(t.recordId, t.createdAt),
    index('ai_evaluations_workspace_idx').on(t.workspaceId, t.createdAt)
  ]
);

/** One row per AI call, successful or not: the audit trail and the rate limit. */
export const usageLogs = pgTable(
  'usage_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workspaceId: text('workspace_id').references(() => workspaces.id, { onDelete: 'set null' }),
    recordId: text('record_id'),
    evaluationId: text('evaluation_id'),
    action: text('action').$type<'ai.review' | 'ai.recheck'>().notNull(),
    status: text('status').$type<'ok' | 'error'>().notNull(),
    errorCode: text('error_code'),
    model: text('model'),
    routedVia: text('routed_via'),
    /** Calls this app made to the gateway, including retries. */
    attempts: integer('attempts').notNull().default(1),
    /** Provider hops the gateway made on its own (X-Fallback-Attempts). */
    fallbackHops: integer('fallback_hops').notNull().default(0),
    promptTokens: integer('prompt_tokens'),
    completionTokens: integer('completion_tokens'),
    latencyMs: integer('latency_ms').notNull().default(0),
    createdAt: at('created_at').notNull().defaultNow()
  },
  (t) => [index('usage_logs_user_idx').on(t.userId, t.createdAt)]
);

/** Fixed-window counters for sign-in and sign-up throttling. */
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  windowStart: at('window_start').notNull()
});

export type UserRow = typeof users.$inferSelect;
export type WorkspaceRow = typeof workspaces.$inferSelect;
export type RecordRow = typeof records.$inferSelect;
export type RevisionRow = typeof recordRevisions.$inferSelect;
export type TaskRow = typeof recordTasks.$inferSelect;
export type EvaluationRow = typeof aiEvaluations.$inferSelect;
export type UsageLogRow = typeof usageLogs.$inferSelect;
