import { getParticipants, getAllParticipantsScores, getRosterEntries, getWeekLockTimes } from '@/app/lib/actions';
import { getActiveSeason, WEEK_NAMES } from '@/app/lib/seasons';
import Image from 'next/image';

export default async function WeeklyLineupPage() {
	const season = await getActiveSeason();
	if (!season) {
		return <p className="text-gray-600 dark:text-gray-400">No season has been set up yet.</p>;
	}

	// Current week = the latest week that has kicked off. Lineups stay hidden until then, so picks
	// aren't visible before they lock.
	const now = new Date();
	const lockTimes = await getWeekLockTimes(season.id);
	const lockedWeeks = lockTimes
		.filter(lt => WEEK_NAMES[lt.week] !== undefined && lt.lockTime && new Date(lt.lockTime) <= now)
		.map(lt => lt.week)
		.sort((a, b) => a - b);
	const currentWeek = lockedWeeks.at(-1);
	if (currentWeek === undefined) {
		return (
			<p className="text-gray-600 dark:text-gray-400">
				{season.name} lineups appear here once the first playoff game kicks off.
			</p>
		);
	}

	const [participants, scores] = await Promise.all([
		getParticipants(season.id),
		getAllParticipantsScores(season.id),
	]);

	// Fetch each participant's picks for the current week
	const participantLineups = await Promise.all(participants.map(async (p) => {
		const entries = await getRosterEntries(p.id, season.id);
		const weekEntries = entries.filter(e => e.week === currentWeek);
		return {
			participant: p,
			entries: weekEntries,
			totalPoints: scores
				.filter(s => s.participantId === p.id)
				.reduce((sum, s) => sum + Number(s.totalPoints), 0),
		};
	}));

	// Order by total points descending
	participantLineups.sort((a, b) => b.totalPoints - a.totalPoints);

	// Helper functions for images
	const getTeamLogoUrl = (team: string) => `https://a.espncdn.com/i/teamlogos/nfl/500/${team}.png`;
	const getPlayerImageUrl = (espnId?: string | null) => espnId ? `https://a.espncdn.com/i/headshots/nfl/players/full/${espnId}.png` : null;

	return (
		<div className="space-y-6">
			<h2 className="text-2xl font-bold mb-4">{season.name} · {WEEK_NAMES[currentWeek] ?? `Week ${currentWeek}`} Lineups</h2>
			<table className="min-w-full border border-gray-300 rounded-lg overflow-hidden">
				<thead>
					<tr>
						<th className="px-4 py-2">Participant</th>
						<th className="px-4 py-2">QB</th>
						<th className="px-4 py-2">RB</th>
						<th className="px-4 py-2">WR</th>
						<th className="px-4 py-2">FLEX</th>
						<th className="px-4 py-2">TEAM</th>
						<th className="px-4 py-2">Total Points</th>
					</tr>
				</thead>
				<tbody>
					{participantLineups.map(({ participant, entries, totalPoints }) => (
						<tr key={participant.id}>
							<td className="border px-4 py-2 font-semibold">{participant.name}</td>
							{['QB','RB','WR','FLEX','TEAM'].map(pos => {
								const entry = entries.find(e => e.position === pos);
								if (pos === 'TEAM' && entry?.pickedTeam) {
									return (
										<td key={pos} className="border px-4 py-2">
											<div className="flex flex-col items-center gap-1">
												<div className="relative w-10 h-10 mb-1">
													<Image src={getTeamLogoUrl(entry.pickedTeam)} alt={entry.pickedTeam} fill className="object-contain" unoptimized />
												</div>
												<span className="text-xs font-semibold">{entry.pickedTeam}</span>
											</div>
										</td>
									);
								} else if (entry?.playerName) {
									const imageUrl = entry.player?.espnId ? getPlayerImageUrl(entry.player.espnId) : null;
									return (
										<td key={pos} className="border px-4 py-2">
											<div className="flex items-center gap-2">
												{imageUrl && (
													<img src={imageUrl} alt={entry.playerName} className="w-8 h-8 rounded-full object-cover" />
												)}
												<span className="text-sm font-semibold">{entry.playerName}</span>
											</div>
										</td>
									);
								} else {
									return <td key={pos} className="border px-4 py-2 text-gray-400 italic">-</td>;
								}
							})}
							<td className="border px-4 py-2 font-bold text-green-700">{totalPoints}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
