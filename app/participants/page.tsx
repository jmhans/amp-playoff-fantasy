import { auth0 } from '@/app/lib/auth0';
import { getParticipants, getAllParticipantsScores, getPickCompletionStatus, getWeekLockTimes } from '@/app/lib/actions';
import { resolveSeason, getJoinDeadline, isJoinOpen } from '@/app/lib/seasons';
import ParticipantsTable from './ParticipantsTable';
import JoinPanel from './JoinPanel';
import StatsRefresh from '@/app/ui/StatsRefresh';
import SeasonSwitcher from '@/app/ui/SeasonSwitcher';
import { isAdmin } from '@/app/lib/auth-utils';

interface Props {
  searchParams: Promise<{ season?: string }>;
}

export default async function ParticipantsPage({ searchParams }: Props) {
  const { season: seasonParam } = await searchParams;
  const session = await auth0.getSession();
  const isLoggedIn = !!session?.user;
  const userSub = isLoggedIn ? session.user.sub : null;
  const userIsAdmin = isLoggedIn ? isAdmin(session.user) : false;

  const { season, all: seasons } = await resolveSeason(seasonParam);
  if (!season) {
    return (
      <p className="text-gray-600 dark:text-gray-400">
        No season has been set up yet{userIsAdmin ? ' — create one under Admin → Seasons.' : '.'}
      </p>
    );
  }

  const [participants, scores, pickStatus, lockTimes] = await Promise.all([
    getParticipants(season.id),
    getAllParticipantsScores(season.id),
    getPickCompletionStatus(season.id),
    getWeekLockTimes(season.id),
  ]);

  // Join box: active season, before the first kickoff. Offer the user's entry names from the
  // previous season that aren't in this one yet.
  const joinOpen = await isJoinOpen(season);
  let returningNames: string[] = [];
  let joinDeadline: Date | null = null;
  if (joinOpen) {
    joinDeadline = await getJoinDeadline(season.id);
    const previous = seasons.find((s) => s.year < season.year);
    if (userSub && previous) {
      const taken = new Set(participants.map((p) => p.name.toLowerCase()));
      returningNames = (await getParticipants(previous.id))
        .filter((p) => p.auth0Id === userSub && !taken.has(p.name.toLowerCase()))
        .map((p) => p.name);
    }
  }
  const myEntryCount = userSub ? participants.filter((p) => p.auth0Id === userSub).length : 0;

  // Determine current week for scoring updates
  // Use the latest week that has locked (games started/in progress)
  // If no weeks locked yet, use week 1. If all locked, use last week.
  const now = new Date();
  const lockedWeeks = lockTimes
    .filter(lt => lt.lockTime && new Date(lt.lockTime) <= now)
    .sort((a, b) => a.week - b.week); // Sort by week number to ensure correct order
  const currentWeek = lockedWeeks.length > 0
    ? lockedWeeks[lockedWeeks.length - 1].week
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
          {season.name}
          {!season.isActive && (
            <span className="ml-2 align-middle text-sm font-normal text-gray-500 dark:text-gray-400">final standings</span>
          )}
        </h2>
        <SeasonSwitcher seasons={seasons} current={season} basePath="/participants" />
      </div>

      {season.isActive && <StatsRefresh seasonId={season.id} week={currentWeek} isAdmin={userIsAdmin} />}

      {joinOpen && (
        <JoinPanel
          seasonName={season.name}
          isLoggedIn={isLoggedIn}
          returningNames={returningNames}
          myEntryCount={myEntryCount}
          deadline={joinDeadline ? joinDeadline.toISOString() : null}
        />
      )}

      {participants.length === 0 ? (
        <p className="text-gray-600 dark:text-gray-400">No entries yet.</p>
      ) : (
        <ParticipantsTable
          participants={participants}
          userAuth0Id={userSub}
          readOnly={!season.isActive}
          scores={scores}
          pickStatus={pickStatus}
          lockTimes={lockTimes}
        />
      )}
    </div>
  );
}
