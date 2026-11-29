/**
 * Writes supabase/migrations/…_blooom_schema.sql from the server's embedded
 * migrations. Run after adding a migration: `npm run supabase:sql`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { renderSupabaseSql, SUPABASE_MIGRATION_FILE } from '../server/db/supabaseSql.js';

mkdirSync(dirname(SUPABASE_MIGRATION_FILE), { recursive: true });
writeFileSync(SUPABASE_MIGRATION_FILE, renderSupabaseSql());
console.log(`Đã ghi ${SUPABASE_MIGRATION_FILE}`);
