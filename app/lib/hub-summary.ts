import { eq } from 'drizzle-orm';
import type { HubSummary } from '@actfan/shared/contracts';
import { db } from '@/app/lib/db';
import { participants } from '@/app/lib/db/schema';
import { getAllParticipantsScores } from '@/app/lib/actions';
import { getActiveSeason, isJoinOpen } from '@/app/lib/seasons';

const ordinal = (n: number) => {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
};

/**
 * A user's Playoff Fantasy teams for the actfansports "My games" dashboard: each of their entries in
 * the active season with its place and total points, totalled the same way as the participants page.
 */
export async function hubSummaryFor(auth0Id: string): Promise<HubSummary> {
  const season = await getActiveSeason();
  if (!season) return { game: 'playoffs', entries: [] };

  const everyone = await db
    .select({ id: participants.id, name: participants.name, auth0Id: participants.auth0Id })
    .from(participants)
    .where(eq(participants.seasonId, season.id));
  const mine = everyone.filter((p) => p.auth0Id === auth0Id);

  const totals = new Map<number, number>();
  if (mine.length > 0) {
    for (const s of await getAllParticipantsScores(season.id)) {
      totals.set(s.participantId, (totals.get(s.participantId) ?? 0) + Number(s.totalPoints));
    }
  }

  const entries = mine.map((p) => {
    const href = `/picks/${p.id}`;
    const pts = totals.get(p.id) ?? 0;
    const place = 1 + everyone.filter((o) => (totals.get(o.id) ?? 0) > pts).length;
    const shown = Math.round(pts * 10) / 10;
    return { name: p.name, headline: `${season.name}: ${ordinal(place)} of ${everyone.length} · ${shown} pts`, href };
  });

  // Not in this season yet but played before: while joining is open, the card invites them back
  // (the hub only shows a game's card when it has entries).
  if (entries.length === 0 && (await isJoinOpen(season))) {
    const [past] = await db
      .select({ id: participants.id })
      .from(participants)
      .where(eq(participants.auth0Id, auth0Id))
      .limit(1);
    if (past) {
      entries.push({
        name: `Join ${season.name}`,
        headline: 'Joining is open until the first playoff kickoff',
        href: '/participants',
      });
    }
  }

  return { game: 'playoffs', entries };
}
