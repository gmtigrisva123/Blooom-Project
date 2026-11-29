/**
 * Renders the embedded migrations as one SQL file for the Supabase CLI
 * (`supabase db push`) or the Supabase SQL editor. Each migration runs only
 * if `schema_migrations` does not list it yet, the same bookkeeping the
 * server uses, so the file can be run any number of times and the server
 * starting afterwards finds nothing left to do.
 *
 * The file in supabase/migrations is generated: `npm run supabase:sql`.
 * A test fails when it falls behind MIGRATIONS.
 */
import { MIGRATIONS } from './migrations.js';

export const SUPABASE_MIGRATION_FILE = 'supabase/migrations/20261129000000_blooom_schema.sql';

// Statements are template literals indented six spaces in migrations.ts;
// drop that, keep the nesting under it, and indent for the do-block.
const indent = (text: string, by: string) =>
  text
    .split('\n')
    .map((line, i) => (i === 0 ? line.trim() : line.replace(/^ {0,6}/, '').trimEnd()))
    .map((line) => (line ? by + line : ''))
    .join('\n');

export function renderSupabaseSql(): string {
  const parts = [
    '-- Blooom: toàn bộ bảng lưu dữ liệu người dùng.',
    '-- TỆP SINH TỰ ĐỘNG từ server/db/migrations.ts — đừng sửa tay.',
    '-- Sinh lại: npm run supabase:sql',
    '--',
    '-- Chạy bao nhiêu lần cũng được: mỗi đợt thay đổi chỉ chạy khi bảng',
    '-- schema_migrations chưa ghi nhận nó (đúng cách máy chủ tự cập nhật).',
    '',
    `create table if not exists public.schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);`
  ];
  for (const migration of MIGRATIONS) {
    for (const statement of migration.statements) {
      if (statement.includes('$migration$')) {
        throw new Error(`Migration ${migration.id} uses the reserved $migration$ quote.`);
      }
    }
    const body = migration.statements
      .map(
        (statement) =>
          `    execute $migration$\n${indent(statement, '      ')}\n    $migration$;`
      )
      .join('\n');
    parts.push(
      '',
      `-- ${migration.id}`,
      `do $$
begin
  if not exists (select 1 from public.schema_migrations where id = '${migration.id}') then
${body}
    insert into public.schema_migrations (id) values ('${migration.id}');
  end if;
end
$$;`
    );
  }
  return parts.join('\n') + '\n';
}
