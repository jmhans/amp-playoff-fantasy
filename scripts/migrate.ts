/**
 * Applies the migrations in ./drizzle to the database in POSTGRES_URL.
 *
 *   npm run db:migrate          → the database in .env.local (dev). Run this after db:generate.
 *   (Vercel build, see "build") → runs only for a Production deploy, i.e. after a merge to main.
 *                                 Preview builds skip it, so a pull request never touches prod.
 *
 * History lives in ampplayoffs.__drizzle_migrations, not drizzle.__drizzle_migrations: this Neon
 * database is shared with amp-pickem, and drizzle only applies migrations newer than the newest row
 * in its table, so a shared table lets one app's migration silently skip the other's. The first run
 * copies this app's rows (matched by timestamp) out of the shared table.
 */
import { config } from 'dotenv';
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';
import { databaseUrl, MIGRATIONS_SCHEMA, MIGRATIONS_TABLE } from '../app/lib/db/url';

const onlyOnProductionDeploy = process.argv.includes('--vercel-build');

if (onlyOnProductionDeploy && process.env.VERCEL_ENV !== 'production') {
  console.log(`[migrate] Skipped: VERCEL_ENV=${process.env.VERCEL_ENV ?? '(not on Vercel)'} — migrations run only on Production deploys.`);
  process.exit(0);
}

if (!process.env.VERCEL) {
  config({ path: '.env.local', quiet: true });
}

const url = databaseUrl();
const host = new URL(url).hostname;
// Production is ep-shiny-dew. Nothing on a developer machine may touch it.
if (!process.env.VERCEL && host.startsWith('ep-shiny-dew')) {
  console.error('[migrate] Refusing to migrate the production database from this machine.');
  process.exit(1);
}

const table = `"${MIGRATIONS_SCHEMA}"."${MIGRATIONS_TABLE}"`;

async function main() {
  const sql = neon(url);
  console.log(`[migrate] Database host: ${host}`);

  await sql.query(`CREATE SCHEMA IF NOT EXISTS "${MIGRATIONS_SCHEMA}"`);
  await sql.query(`CREATE TABLE IF NOT EXISTS ${table} (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)`);

  const [{ n }] = (await sql.query(`SELECT COUNT(*)::int AS n FROM ${table}`)) as { n: number }[];
  if (n === 0) {
    const [{ shared }] = (await sql.query(
      `SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS shared`,
    )) as { shared: boolean }[];
    if (shared) {
      const journal = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as {
        entries: { when: number; tag: string }[];
      };
      const whens = journal.entries.map((e) => e.when);
      const copied = await sql.query(
        `INSERT INTO ${table} (hash, created_at)
         SELECT hash, created_at FROM drizzle.__drizzle_migrations
         WHERE created_at = ANY($1::bigint[]) ORDER BY created_at RETURNING created_at`,
        [whens],
      );
      console.log(`[migrate] Started this app's own history: copied ${copied.length} applied migration(s) from the shared table.`);
    }
  }

  await migrate(drizzle(sql), {
    migrationsFolder: 'drizzle',
    migrationsSchema: MIGRATIONS_SCHEMA,
    migrationsTable: MIGRATIONS_TABLE,
  });

  const [last] = (await sql.query(`SELECT created_at FROM ${table} ORDER BY created_at DESC LIMIT 1`)) as {
    created_at: string;
  }[];
  console.log(`[migrate] Up to date (latest applied migration: ${last?.created_at ?? 'none'}).`);
}

main().catch((error) => {
  console.error('[migrate] Failed:', error);
  process.exit(1);
});
