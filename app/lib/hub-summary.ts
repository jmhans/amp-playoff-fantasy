import { eq } from 'drizzle-orm';
import type { HubSummary } from '@actfan/shared/contracts';
import { db } from '@/app/lib/db';
import { participants, seasons } from '@/app/lib/db/schema';
import { getAllParticipantsScores } from '@/app/lib/actions';

const ordinal = (n: number) => {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
};

/**
 * A user's Playoff Fantasy teams for the actfansports "My games" dashboard: each team's place
 * and total points in the active season, totalled the same way as the participants page.
 */
export async function hubSummaryFor(auth0Id: string): Promise<HubSummary> {
  const everyone = await db
    .select({ id: participants.id, name: participants.name, auth0Id: participants.auth0Id })
    .from(participants);
  const mine = everyone.filter((p) => p.auth0Id === auth0Id);
  const [season] = await db.select().from(seasons).where(eq(seasons.isActive, true)).limit(1);

  const totals = new Map<number, number>();
  if (season && mine.length > 0) {
    for (const s of await getAllParticipantsScores(season.id)) {
      totals.set(s.participantId, (totals.get(s.participantId) ?? 0) + Number(s.totalPoints));
    }
  }

  const entries = mine.map((p) => {
    const href = `/picks/${p.id}`;
    if (!season) return { name: p.name, headline: 'No active season', href };
    const pts = totals.get(p.id) ?? 0;
    const place = 1 + everyone.filter((o) => (totals.get(o.id) ?? 0) > pts).length;
    const shown = Math.round(pts * 10) / 10;
    return { name: p.name, headline: `${season.name}: ${ordinal(place)} of ${everyone.length} · ${shown} pts`, href };
  });

  return { game: 'playoffs', entries };
}
