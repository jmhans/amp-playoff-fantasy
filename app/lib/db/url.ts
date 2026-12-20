/**
 * The one database this process may use. Every environment supplies its own value: Vercel
 * Production its production database, Vercel Preview and local `.env.local` the dev branch.
 * There is deliberately no NODE_ENV switch and no "dev" fallback variable, so nothing running on a
 * developer machine can reach production by accident.
 *
 * POSTGRES_URL wins over AMP_PLAYOFF_POSTGRES_URL (the name the Vercel Storage integration uses),
 * matching what production has always read.
 */
export function databaseUrl(): string {
  const url = process.env.POSTGRES_URL || process.env.AMP_PLAYOFF_POSTGRES_URL;
  if (!url) {
    throw new Error('Database URL not found. Set POSTGRES_URL (or AMP_PLAYOFF_POSTGRES_URL).');
  }
  if (process.env.VERCEL_ENV !== 'production' && new URL(url).hostname.startsWith('ep-shiny-dew')) {
    throw new Error('Refusing to connect to the production database outside a Production deployment.');
  }
  return url;
}

/** This app keeps its migration history in its own schema; the Neon database is shared with amp-pickem. */
export const MIGRATIONS_SCHEMA = 'ampplayoffs';
export const MIGRATIONS_TABLE = '__drizzle_migrations';
