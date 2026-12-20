import { getPlayerStatsForWeek } from '@/app/lib/actions';
import { resolveSeason } from '@/app/lib/seasons';
import SeasonSwitcher from '@/app/ui/SeasonSwitcher';
import PlayerStatsTable from './PlayerStatsTable';

interface Props {
  searchParams: Promise<{ week?: string; season?: string }>;
}

export default async function PlayerStatsPage({ searchParams }: Props) {
  const params = await searchParams;
  const { season, all: seasons } = await resolveSeason(params.season);
  if (!season) {
    return <p className="text-gray-600 dark:text-gray-400">No season has been set up yet.</p>;
  }

  const selectedWeek = params.week ? parseInt(params.week) : 1;
  const playerStats = await getPlayerStatsForWeek(season.id, selectedWeek);

  return (
    <div className="flex flex-col">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Player Stats
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View stats for rostered players by week · {season.name}
          </p>
        </div>
        <SeasonSwitcher seasons={seasons} current={season} basePath="/stats" extraQuery={`week=${selectedWeek}`} />
      </div>

      <PlayerStatsTable
        key={season.id}
        playerStats={playerStats}
        currentWeek={selectedWeek}
        seasonId={season.id}
      />
    </div>
  );
}
