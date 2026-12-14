'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@auth0/nextjs-auth0/client';
import { GameBar, type GameBarLink } from '@actfan/shared/game-bar';
import { isAdmin } from '@/app/lib/auth-utils';
import { getParticipantsByAuth0Id } from '@/app/lib/actions';
import { lusitana } from '@/app/ui/fonts';

// Playoff Fantasy's nav strip under the site header. Login/logout and the user's name are in the
// site header; the user's own teams get links here.
export default function Header() {
  const { user } = useUser();
  const [myTeams, setMyTeams] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    if (user?.sub) getParticipantsByAuth0Id(user.sub).then(setMyTeams);
  }, [user?.sub]);

  const links: GameBarLink[] = [
    { href: '/participants', label: 'Participants' },
    { href: '/participants/weekly-lineup', label: 'Current Week' },
    { href: '/stats', label: 'Player Stats' },
    ...myTeams.map((t) => ({ href: `/picks/${t.id}`, label: myTeams.length === 1 ? 'My Team' : t.name })),
    ...(user && isAdmin(user) ? [{ href: '/admin', label: 'Admin' }] : []),
  ];

  return (
    <GameBar
      title={<span className={lusitana.className}>AMP Playoff Fantasy</span>}
      home="/participants"
      color="#f97316"
      links={links}
    />
  );
}
