import Link from 'next/link';
import { redirect } from 'next/navigation';
import { and, count, eq, inArray, isNotNull, min, sql } from 'drizzle-orm';
import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';
import { db } from '@/app/lib/db';
import { games, participants, players } from '@/app/lib/db/schema';
import { getAllSeasons, getJoinDeadline, WEEKS, WEEK_NAMES } from '@/app/lib/seasons';
import { loginUrl } from '@actfan/shared/paths';
import HomeButton from '@/app/ui/home-button';
import SeasonsAdmin from './SeasonsAdmin';

export const dynamic = 'force-dynamic';

const fmt = (d: Date | null) =>
  d
    ? d.toLocaleString('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      })
    : '—';

function Step({ done, children }: { done: boolean | null; children: React.ReactNode }) {
  const mark = done === null ? '○' : done ? '✅' : '⬜';
  return (
    <li className="flex gap-2">
      <span aria-hidden>{mark}</span>
      <div>{children}</div>
    </li>
  );
}

export default async function SeasonsPage() {
  const session = await auth0.getSession();
  if (!session?.user) redirect(loginUrl('/admin/seasons'));
  if (!isAdmin(session.user)) redirect('/');

  const seasons = await getAllSeasons();
  const entryCounts = await db
    .select({ seasonId: participants.seasonId, n: count(), claimed: count(participants.auth0Id) })
    .from(participants)
    .groupBy(participants.seasonId);
  const rows = seasons.map((s) => ({
    id: s.id,
    year: s.year,
    name: s.name,
    isActive: s.isActive,
    entries: entryCounts.find((c) => c.seasonId === s.id)?.n ?? 0,
  }));
  const now = new Date();
  const suggestedYear = seasons.length ? Math.max(...seasons.map((s) => s.year)) + 1 : now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1;

  const active = seasons.find((s) => s.isActive);

  // Setup checklist for the active season
  let checklist: React.ReactNode = null;
  if (active) {
    const counts = entryCounts.find((c) => c.seasonId === active.id);
    const weekRows = await db
      .select({
        week: games.week,
        games: count(),
        spreads: count(games.spread),
        espnIds: count(games.espnGameId),
        kickoff: min(games.gameTime),
      })
      .from(games)
      .where(eq(games.seasonId, active.id))
      .groupBy(games.week);
    const gameTeams = (
      await db
        .select({ home: games.homeTeam, away: games.awayTeam })
        .from(games)
        .where(eq(games.seasonId, active.id))
    ).flatMap((g) => [g.home, g.away]);
    const [pickable] = gameTeams.length
      ? await db
          .select({ n: count(), teams: sql<number>`COUNT(DISTINCT ${players.team})` })
          .from(players)
          .where(and(inArray(players.team, gameTeams), isNotNull(players.espnId)))
      : [{ n: 0, teams: 0 }];
    const deadline = await getJoinDeadline(active.id);
    const week1 = weekRows.find((w) => w.week === 1);

    checklist = (
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{active.name} setup checklist</h2>
        <p className="text-sm text-gray-500">
          Step by step in <code>SEASON_SETUP.md</code> in the repo.
        </p>
        <ol className="space-y-2 text-sm text-gray-800 dark:text-gray-200">
          <Step done={(counts?.n ?? 0) > 0}>
            <strong>Entries:</strong> {counts?.n ?? 0} ({counts?.claimed ?? 0} owned by a login). Joining{' '}
            {deadline && deadline <= now ? 'closed' : 'is open'} — closes at the first kickoff: {fmt(deadline)}.
          </Step>
          <Step done={!!week1 && week1.games > 0}>
            <strong>Wild Card games loaded:</strong> {week1?.games ?? 0} of 6.{' '}
            <Link className="text-blue-600 underline" href="/admin/spreads">
              Manage Spreads → Week 1
            </Link>{' '}
            loads them from ESPN once the playoff field is set (after the last regular-season week).
          </Step>
          <Step done={gameTeams.length > 0 ? Number(pickable.teams) === new Set(gameTeams).size : null}>
            <strong>Players synced:</strong>{' '}
            {gameTeams.length > 0
              ? `${pickable.n} players on ${pickable.teams} of the ${new Set(gameTeams).size} teams in loaded games.`
              : 'load the Wild Card games first.'}{' '}
            <Link className="text-blue-600 underline" href="/admin/sync-players">
              Sync Players
            </Link>{' '}
            → “Select teams in this season’s games”, tick the two #1 seeds (Wild Card bye) → Import. Their
            players only count here once the Divisional games are loaded.
          </Step>
          {WEEKS.map((w) => {
            const r = weekRows.find((x) => x.week === w);
            return (
              <Step key={w} done={r ? r.spreads === r.games && r.espnIds === r.games : false}>
                <strong>
                  Week {w} ({WEEK_NAMES[w]}):
                </strong>{' '}
                {r
                  ? `${r.games} games, ${r.spreads} spreads set${r.espnIds < r.games ? `, ${r.games - r.espnIds} missing ESPN ids` : ''}; locks ${fmt(r.kickoff ? new Date(r.kickoff) : null)}`
                  : 'not loaded yet'}
              </Step>
            );
          })}
        </ol>
      </section>
    );
  }

  return (
    <main className="flex min-h-screen flex-col gap-8 p-6 bg-white dark:bg-gray-900">
      <HomeButton />
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Seasons</h1>
      {checklist}
      <SeasonsAdmin seasons={rows} suggestedYear={suggestedYear} />
    </main>
  );
}
