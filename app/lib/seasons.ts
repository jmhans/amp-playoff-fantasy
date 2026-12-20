import { desc, eq, min, and } from 'drizzle-orm';
import { db } from '@/app/lib/db';
import { games, seasons } from '@/app/lib/db/schema';

// Server-side season lookups (not server actions). A season's `year` is the NFL season it closes
// out: year 2026 = the 2026 regular season, whose playoffs are played in Jan–Feb 2027.

export type Season = typeof seasons.$inferSelect;

/** Fantasy weeks in a season. ESPN's playoff week 4 is the Pro Bowl, so it is skipped. */
export const WEEKS = [1, 2, 3, 5] as const;
export const WEEK_NAMES: Record<number, string> = {
  1: 'Wild Card',
  2: 'Divisional',
  3: 'Conference',
  5: 'Super Bowl',
};

export async function getActiveSeason(): Promise<Season | null> {
  const [season] = await db.select().from(seasons).where(eq(seasons.isActive, true)).limit(1);
  return season ?? null;
}

export async function getAllSeasons(): Promise<Season[]> {
  return db.select().from(seasons).orderBy(desc(seasons.year));
}

export async function getSeasonById(id: number): Promise<Season | null> {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, id)).limit(1);
  return season ?? null;
}

/**
 * The season a page shows: `?season=<year>` if it names one, else the active season (else the
 * newest). Returns every season too, for the season switcher.
 */
export async function resolveSeason(yearParam?: string): Promise<{ season: Season | null; all: Season[] }> {
  const all = await getAllSeasons();
  const year = yearParam ? parseInt(yearParam, 10) : NaN;
  const season = all.find((s) => s.year === year) ?? all.find((s) => s.isActive) ?? all[0] ?? null;
  return { season, all };
}

/** First kickoff of Wild Card weekend: picks for week 1 lock and joining closes. Null until games are loaded. */
export async function getJoinDeadline(seasonId: number): Promise<Date | null> {
  const [row] = await db
    .select({ first: min(games.gameTime) })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
  return row?.first ? new Date(row.first) : null;
}

/** People can join (create entries in) the active season until the first playoff game kicks off. */
export async function isJoinOpen(season: Season): Promise<boolean> {
  if (!season.isActive) return false;
  const deadline = await getJoinDeadline(season.id);
  return !deadline || Date.now() < deadline.getTime();
}
