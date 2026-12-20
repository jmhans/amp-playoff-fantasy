import { auth0 } from '@/app/lib/auth0';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { isAdmin } from '@/app/lib/auth-utils';
import { db } from '@/app/lib/db';
import { games } from '@/app/lib/db/schema';
import { getActiveSeason } from '@/app/lib/seasons';
import SyncPlayersClient from './SyncPlayersClient';
import AdminHeader from '../AdminHeader';
import { loginUrl } from '@actfan/shared/paths';

export default async function SyncPlayersPage() {
  const session = await auth0.getSession();
  
  if (!session?.user) {
    redirect(loginUrl('/admin/sync-players'));
  }

  if (!isAdmin(session.user)) {
    redirect('/');
  }

  // Teams in any loaded game this season. Wild Card weekend has 12 of the 14 playoff teams; the two
  // #1 seeds (bye) appear once the Divisional games are loaded, or can be ticked by hand.
  const season = await getActiveSeason();
  const wildCard = season
    ? await db
        .select({ home: games.homeTeam, away: games.awayTeam })
        .from(games)
        .where(eq(games.seasonId, season.id))
    : [];
  const playoffTeams = [...new Set(wildCard.flatMap((g) => [g.home, g.away]))].sort();

  return (
    <main>
      <AdminHeader title="Sync Players" description="Import QB/RB/WR/TE rosters from ESPN for the playoff teams." />
      <SyncPlayersClient playoffTeams={playoffTeams} />
    </main>
  );
}
