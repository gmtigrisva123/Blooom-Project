/**
 * One database handle, two engines.
 *
 * With DATABASE_URL the server talks to PostgreSQL through node-postgres.
 * Without it, it opens PGlite — PostgreSQL compiled to WebAssembly — on a
 * folder next to the project, so a fresh clone runs with real persistence and
 * no database to install. Both speak the same SQL, so the schema, migrations
 * and queries are written once.
 */
import { mkdir } from 'node:fs/promises';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';
import { migrate } from './migrations.js';
import { postgresConfig, type DatabaseSsl } from './postgresConfig.js';

/**
 * Raw results from either engine expose their rows the same way; the HKT
 * below tells Drizzle so `db.execute()` is typed for both.
 */
interface RowsResultHKT extends PgQueryResultHKT {
  type: { rows: Record<string, unknown>[] };
}

export type Db = PgDatabase<RowsResultHKT, typeof schema>;

export interface Database {
  db: Db;
  engine: 'postgres' | 'pglite';
  close(): Promise<void>;
}

export interface DatabaseOptions {
  databaseUrl?: string | undefined;
  /** TLS for PostgreSQL; 'auto' encrypts Supabase hosts (see postgresConfig). */
  databaseSsl?: DatabaseSsl;
  databaseCaCert?: string | undefined;
  /** Connections per process. Keep it small on serverless platforms. */
  poolMax?: number;
  /** Folder for PGlite files; 'memory' keeps everything in RAM (tests). */
  pgliteDir?: string | 'memory';
}

export async function openDatabase(options: DatabaseOptions): Promise<Database> {
  let database: Database;
  if (options.databaseUrl) {
    const [{ default: pg }, { drizzle }] = await Promise.all([
      import('pg'),
      import('drizzle-orm/node-postgres')
    ]);
    const pool = new pg.Pool(
      postgresConfig({
        url: options.databaseUrl,
        ssl: options.databaseSsl ?? 'auto',
        caCert: options.databaseCaCert,
        poolMax: options.poolMax ?? 10
      })
    );
    // A dropped idle connection must not take the process down.
    pool.on('error', (error) => console.error('[db] idle connection error:', error.message));
    database = {
      db: drizzle(pool, { schema }) as unknown as Db,
      engine: 'postgres',
      close: () => pool.end()
    };
  } else {
    const [{ PGlite }, { drizzle }] = await Promise.all([
      import('@electric-sql/pglite'),
      import('drizzle-orm/pglite')
    ]);
    const dir = options.pgliteDir ?? '.data/pglite';
    if (dir !== 'memory') await mkdir(dir, { recursive: true });
    const client = dir === 'memory' ? new PGlite() : new PGlite(dir);
    await client.waitReady;
    database = {
      db: drizzle(client, { schema }) as unknown as Db,
      engine: 'pglite',
      close: () => client.close()
    };
  }
  await migrate(database.db);
  return database;
}
