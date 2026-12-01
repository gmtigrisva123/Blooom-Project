/**
 * Schema migrations, in order, as plain SQL. They are embedded in code (not
 * read from a folder) so a bundled or serverless build can never ship without
 * them. Applied migrations are remembered by id; never edit one that has been
 * released — add a new entry instead.
 */
import { sql } from 'drizzle-orm';
import type { Db } from './client.js';

export interface Migration {
  id: string;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    id: '0001_accounts_and_workspaces',
    statements: [
      `create table users (
        id text primary key,
        email text not null,
        name text not null,
        password_hash text,
        last_workspace_id text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`,
      `create unique index users_email_key on users (email)`,
      `create table sessions (
        id text primary key,
        user_id text not null references users (id) on delete cascade,
        created_at timestamptz not null default now(),
        last_seen_at timestamptz not null default now(),
        expires_at timestamptz not null,
        user_agent text
      )`,
      `create index sessions_user_idx on sessions (user_id)`,
      `create index sessions_expiry_idx on sessions (expires_at)`,
      `create table oauth_accounts (
        provider text not null,
        provider_user_id text not null,
        user_id text not null references users (id) on delete cascade,
        email text not null,
        created_at timestamptz not null default now(),
        primary key (provider, provider_user_id)
      )`,
      `create index oauth_accounts_user_idx on oauth_accounts (user_id)`,
      `create table workspaces (
        id text primary key,
        owner_id text not null references users (id) on delete cascade,
        name text not null,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`,
      `create index workspaces_owner_idx on workspaces (owner_id, created_at)`,
      `create table rate_limits (
        key text primary key,
        count integer not null,
        window_start timestamptz not null
      )`
    ]
  },
  {
    id: '0002_records_and_reviews',
    statements: [
      `create table records (
        id text primary key,
        workspace_id text not null references workspaces (id) on delete cascade,
        author_id text not null references users (id) on delete cascade,
        kind text not null check (kind in ('ke-hoach', 'quyet-dinh', 'dieu-dang-lo', 'thoi-quen')),
        title text not null default '',
        content text not null default '',
        content_hash text not null,
        pinned boolean not null default false,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`,
      `create index records_workspace_idx on records (workspace_id, updated_at)`,
      `create table record_revisions (
        id text primary key,
        record_id text not null references records (id) on delete cascade,
        title text not null,
        content text not null,
        reason text not null check (reason in ('ai-rewrite', 'restore')),
        evaluation_id text,
        created_at timestamptz not null default now()
      )`,
      `create index record_revisions_record_idx on record_revisions (record_id, created_at)`,
      `create table record_tasks (
        id text primary key,
        record_id text not null references records (id) on delete cascade,
        workspace_id text not null references workspaces (id) on delete cascade,
        text text not null,
        done boolean not null default false,
        done_at timestamptz,
        source text not null default 'manual' check (source in ('ai', 'manual')),
        evaluation_id text,
        created_at timestamptz not null default now()
      )`,
      `create index record_tasks_record_idx on record_tasks (record_id, created_at)`,
      `create index record_tasks_workspace_idx on record_tasks (workspace_id, done, created_at)`,
      `create table ai_evaluations (
        id text primary key,
        record_id text not null references records (id) on delete cascade,
        workspace_id text not null references workspaces (id) on delete cascade,
        user_id text not null references users (id) on delete cascade,
        scope text not null check (scope in ('full', 'criterion')),
        focus text,
        parent_id text,
        content_hash text not null,
        score integer not null check (score between 0 and 100),
        summary text not null,
        criteria jsonb not null,
        strengths jsonb not null,
        gaps jsonb not null,
        next_steps jsonb not null,
        rewrites jsonb not null,
        routed_via text,
        created_at timestamptz not null default now()
      )`,
      `create index ai_evaluations_record_idx on ai_evaluations (record_id, created_at)`,
      `create index ai_evaluations_workspace_idx on ai_evaluations (workspace_id, created_at)`,
      `create table usage_logs (
        id text primary key,
        user_id text not null references users (id) on delete cascade,
        workspace_id text references workspaces (id) on delete set null,
        record_id text,
        evaluation_id text,
        action text not null check (action in ('ai.review', 'ai.recheck')),
        status text not null check (status in ('ok', 'error')),
        error_code text,
        model text,
        routed_via text,
        attempts integer not null default 1,
        fallback_hops integer not null default 0,
        prompt_tokens integer,
        completion_tokens integer,
        latency_ms integer not null default 0,
        created_at timestamptz not null default now()
      )`,
      `create index usage_logs_user_idx on usage_logs (user_id, created_at)`
    ]
  },
  {
    // Supabase publishes every table in the public schema through its REST
    // API to anyone holding the project's anon key. Row level security with
    // no policies closes that door: only the table owner (the role this
    // server connects as) can read or write. Elsewhere it changes nothing.
    id: '0003_row_level_security',
    statements: [
      'users',
      'sessions',
      'oauth_accounts',
      'workspaces',
      'rate_limits',
      'records',
      'record_revisions',
      'record_tasks',
      'ai_evaluations',
      'usage_logs',
      'schema_migrations'
    ].map((table) => `alter table ${table} enable row level security`)
  },
  {
    id: '0004_password_resets',
    statements: [
      `create table password_resets (
        id text primary key,
        user_id text not null references users (id) on delete cascade,
        token_hash text not null,
        created_at timestamptz not null default now(),
        expires_at timestamptz not null,
        used_at timestamptz
      )`,
      `create unique index password_resets_token_key on password_resets (token_hash)`,
      `create index password_resets_user_idx on password_resets (user_id)`,
      // Closed to Supabase's public API like every other table (see 0003).
      `alter table password_resets enable row level security`
    ]
  }
];

/** Bring the database up to date. Safe to call on every start. */
export async function migrate(db: Db): Promise<string[]> {
  await db.execute(
    sql.raw(
      `create table if not exists schema_migrations (
        id text primary key,
        applied_at timestamptz not null default now()
      )`
    )
  );
  const applied: string[] = [];
  for (const migration of MIGRATIONS) {
    await db.transaction(async (tx) => {
      // Two servers starting together must not both run the same migration.
      await tx.execute(sql`select pg_advisory_xact_lock(7203114)`);
      const seen = await tx.execute(
        sql`select 1 from schema_migrations where id = ${migration.id}`
      );
      if (seen.rows.length > 0) return;
      for (const statement of migration.statements) await tx.execute(sql.raw(statement));
      await tx.execute(sql`insert into schema_migrations (id) values (${migration.id})`);
      applied.push(migration.id);
    });
  }
  return applied;
}
