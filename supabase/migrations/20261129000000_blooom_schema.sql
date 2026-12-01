-- Blooom: toàn bộ bảng lưu dữ liệu người dùng.
-- TỆP SINH TỰ ĐỘNG từ server/db/migrations.ts — đừng sửa tay.
-- Sinh lại: npm run supabase:sql
--
-- Chạy bao nhiêu lần cũng được: mỗi đợt thay đổi chỉ chạy khi bảng
-- schema_migrations chưa ghi nhận nó (đúng cách máy chủ tự cập nhật).

create table if not exists public.schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

-- 0001_accounts_and_workspaces
do $$
begin
  if not exists (select 1 from public.schema_migrations where id = '0001_accounts_and_workspaces') then
    execute $migration$
      create table users (
        id text primary key,
        email text not null,
        name text not null,
        password_hash text,
        last_workspace_id text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    $migration$;
    execute $migration$
      create unique index users_email_key on users (email)
    $migration$;
    execute $migration$
      create table sessions (
        id text primary key,
        user_id text not null references users (id) on delete cascade,
        created_at timestamptz not null default now(),
        last_seen_at timestamptz not null default now(),
        expires_at timestamptz not null,
        user_agent text
      )
    $migration$;
    execute $migration$
      create index sessions_user_idx on sessions (user_id)
    $migration$;
    execute $migration$
      create index sessions_expiry_idx on sessions (expires_at)
    $migration$;
    execute $migration$
      create table oauth_accounts (
        provider text not null,
        provider_user_id text not null,
        user_id text not null references users (id) on delete cascade,
        email text not null,
        created_at timestamptz not null default now(),
        primary key (provider, provider_user_id)
      )
    $migration$;
    execute $migration$
      create index oauth_accounts_user_idx on oauth_accounts (user_id)
    $migration$;
    execute $migration$
      create table workspaces (
        id text primary key,
        owner_id text not null references users (id) on delete cascade,
        name text not null,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    $migration$;
    execute $migration$
      create index workspaces_owner_idx on workspaces (owner_id, created_at)
    $migration$;
    execute $migration$
      create table rate_limits (
        key text primary key,
        count integer not null,
        window_start timestamptz not null
      )
    $migration$;
    insert into public.schema_migrations (id) values ('0001_accounts_and_workspaces');
  end if;
end
$$;

-- 0002_records_and_reviews
do $$
begin
  if not exists (select 1 from public.schema_migrations where id = '0002_records_and_reviews') then
    execute $migration$
      create table records (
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
      )
    $migration$;
    execute $migration$
      create index records_workspace_idx on records (workspace_id, updated_at)
    $migration$;
    execute $migration$
      create table record_revisions (
        id text primary key,
        record_id text not null references records (id) on delete cascade,
        title text not null,
        content text not null,
        reason text not null check (reason in ('ai-rewrite', 'restore')),
        evaluation_id text,
        created_at timestamptz not null default now()
      )
    $migration$;
    execute $migration$
      create index record_revisions_record_idx on record_revisions (record_id, created_at)
    $migration$;
    execute $migration$
      create table record_tasks (
        id text primary key,
        record_id text not null references records (id) on delete cascade,
        workspace_id text not null references workspaces (id) on delete cascade,
        text text not null,
        done boolean not null default false,
        done_at timestamptz,
        source text not null default 'manual' check (source in ('ai', 'manual')),
        evaluation_id text,
        created_at timestamptz not null default now()
      )
    $migration$;
    execute $migration$
      create index record_tasks_record_idx on record_tasks (record_id, created_at)
    $migration$;
    execute $migration$
      create index record_tasks_workspace_idx on record_tasks (workspace_id, done, created_at)
    $migration$;
    execute $migration$
      create table ai_evaluations (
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
      )
    $migration$;
    execute $migration$
      create index ai_evaluations_record_idx on ai_evaluations (record_id, created_at)
    $migration$;
    execute $migration$
      create index ai_evaluations_workspace_idx on ai_evaluations (workspace_id, created_at)
    $migration$;
    execute $migration$
      create table usage_logs (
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
      )
    $migration$;
    execute $migration$
      create index usage_logs_user_idx on usage_logs (user_id, created_at)
    $migration$;
    insert into public.schema_migrations (id) values ('0002_records_and_reviews');
  end if;
end
$$;

-- 0003_row_level_security
do $$
begin
  if not exists (select 1 from public.schema_migrations where id = '0003_row_level_security') then
    execute $migration$
      alter table users enable row level security
    $migration$;
    execute $migration$
      alter table sessions enable row level security
    $migration$;
    execute $migration$
      alter table oauth_accounts enable row level security
    $migration$;
    execute $migration$
      alter table workspaces enable row level security
    $migration$;
    execute $migration$
      alter table rate_limits enable row level security
    $migration$;
    execute $migration$
      alter table records enable row level security
    $migration$;
    execute $migration$
      alter table record_revisions enable row level security
    $migration$;
    execute $migration$
      alter table record_tasks enable row level security
    $migration$;
    execute $migration$
      alter table ai_evaluations enable row level security
    $migration$;
    execute $migration$
      alter table usage_logs enable row level security
    $migration$;
    execute $migration$
      alter table schema_migrations enable row level security
    $migration$;
    insert into public.schema_migrations (id) values ('0003_row_level_security');
  end if;
end
$$;

-- 0004_password_resets
do $$
begin
  if not exists (select 1 from public.schema_migrations where id = '0004_password_resets') then
    execute $migration$
      create table password_resets (
        id text primary key,
        user_id text not null references users (id) on delete cascade,
        token_hash text not null,
        created_at timestamptz not null default now(),
        expires_at timestamptz not null,
        used_at timestamptz
      )
    $migration$;
    execute $migration$
      create unique index password_resets_token_key on password_resets (token_hash)
    $migration$;
    execute $migration$
      create index password_resets_user_idx on password_resets (user_id)
    $migration$;
    execute $migration$
      alter table password_resets enable row level security
    $migration$;
    insert into public.schema_migrations (id) values ('0004_password_resets');
  end if;
end
$$;
