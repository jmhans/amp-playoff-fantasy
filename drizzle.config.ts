import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { databaseUrl, MIGRATIONS_SCHEMA, MIGRATIONS_TABLE } from './app/lib/db/url';

config({ path: '.env.local' });

// Used for `npm run db:generate` (no database needed) and `npm run db:studio` (dev, from .env.local).
// Migrations are applied by scripts/migrate.ts, not drizzle-kit — see SEASON_SETUP.md.
export default defineConfig({
  out: './drizzle',
  schema: './app/lib/db/schema.ts',
  dialect: 'postgresql',
  schemaFilter: ['ampplayoffs'],
  migrations: { schema: MIGRATIONS_SCHEMA, table: MIGRATIONS_TABLE },
  dbCredentials: {
    get url() {
      return databaseUrl();
    },
  },
});
