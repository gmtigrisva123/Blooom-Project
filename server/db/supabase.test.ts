import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { MIGRATIONS } from './migrations.js';
import { postgresConfig } from './postgresConfig.js';
import { renderSupabaseSql, SUPABASE_MIGRATION_FILE } from './supabaseSql.js';

test('supabase migration file matches the embedded migrations', () => {
  assert.equal(
    readFileSync(SUPABASE_MIGRATION_FILE, 'utf8'),
    renderSupabaseSql(),
    'supabase/ is out of date: run `npm run supabase:sql`'
  );
});

test('supabase SQL builds the schema, records it, and can run twice', async () => {
  const db = new PGlite();
  const sql = renderSupabaseSql();
  await db.exec(sql);
  await db.exec(sql);
  const applied = await db.query<{ id: string }>(
    'select id from schema_migrations order by id'
  );
  assert.deepEqual(
    applied.rows.map((row) => row.id),
    MIGRATIONS.map((migration) => migration.id)
  );
  const rls = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select relname, relrowsecurity from pg_class where relname = 'users'`
  );
  assert.equal(rls.rows[0]?.relrowsecurity, true);
  await db.close();
});

test('postgresConfig: Supabase is encrypted without system-root verification', () => {
  const config = postgresConfig({
    url: 'postgres://u:p@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require',
    ssl: 'auto',
    poolMax: 3
  });
  assert.deepEqual(config.ssl, { rejectUnauthorized: false });
  assert.ok(!String(config.connectionString).includes('sslmode'));
  assert.equal(config.max, 3);
});

test('postgresConfig: local is plain, verify-full and a CA certificate verify', () => {
  assert.equal(
    postgresConfig({ url: 'postgres://u@localhost/db', ssl: 'auto', poolMax: 1 }).ssl,
    false
  );
  assert.deepEqual(
    postgresConfig({
      url: 'postgres://u@h.neon.tech/db?sslmode=verify-full',
      ssl: 'auto',
      poolMax: 1
    }).ssl,
    { rejectUnauthorized: true }
  );
  assert.deepEqual(
    postgresConfig({
      url: 'postgres://u@db.abc.supabase.co/postgres',
      ssl: 'auto',
      caCert: 'A\\nB',
      poolMax: 1
    }).ssl,
    { rejectUnauthorized: true, ca: 'A\nB' }
  );
  assert.equal(
    postgresConfig({ url: 'postgres://u@db.abc.supabase.co/postgres', ssl: 'off', poolMax: 1 })
      .ssl,
    false
  );
});
