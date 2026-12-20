import { auth0 } from '@/app/lib/auth0';
import { getParticipantById, getWeekLockTimes } from '@/app/lib/actions';
import { getSeasonById } from '@/app/lib/seasons';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import PicksClientWrapper from './PicksClientWrapper';
import { isAdmin } from '@/app/lib/auth-utils';
import { loginUrl } from '@actfan/shared/paths';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export default async function PicksPage({ params }: Props) {
  const session = await auth0.getSession();
  const { id } = await params;

  if (!session?.user) {
    redirect(loginUrl(`/picks/${id}`));
  }

  const participantId = parseInt(id);
  const participant = Number.isNaN(participantId) ? null : await getParticipantById(participantId);

  if (!participant) {
    redirect('/participants');
  }

  // An entry belongs to one season; entries from past seasons are read-only for everyone.
  const season = await getSeasonById(participant.seasonId);
  const seasonIsActive = !!season?.isActive;
  const lockTimes = await getWeekLockTimes(participant.seasonId);

  // Check if user owns this participant or is admin
  const isOwner = participant.auth0Id === session.user.sub;
  const userIsAdmin = isAdmin(session.user);
  const canEdit = seasonIsActive && (isOwner || userIsAdmin);
  const backHref = seasonIsActive || !season ? '/participants' : `/participants?season=${season.year}`;

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href={backHref}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
          aria-label="Back to Participants"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
          </svg>
        </Link>
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
            {participant.name} - Picks
          </h2>
          {season && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {season.name}
              {!seasonIsActive && ' · past season'}
            </p>
          )}
        </div>
      </div>

      <PicksClientWrapper
        participantId={participantId}
        participantName={participant.name}
        seasonId={participant.seasonId}
        canEdit={canEdit}
        isOwner={isOwner}
        seasonIsActive={seasonIsActive}
        userIsAdmin={userIsAdmin && seasonIsActive}
        lockTimes={lockTimes}
        hidePicksUntilLock={participant.hidePicksUntilLock || false}
      />
    </div>
  );
}
