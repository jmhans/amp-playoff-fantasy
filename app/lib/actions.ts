'use server';

import { db } from '@/app/lib/db';
import { participants, rosterEntries, seasons, players, playerGameStats, games } from '@/app/lib/db/schema';
import { eq, and, sql as dsql } from 'drizzle-orm';
import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';
import { getActiveSeason, isJoinOpen, WEEKS } from '@/app/lib/seasons';

/** The logged-in user's Auth0 id and admin flag, read from the session cookie (never from the caller). */
async function currentUser() {
  const session = await auth0.getSession();
  const user = session?.user;
  return user ? { sub: user.sub as string, email: (user.email as string | undefined) ?? null, admin: isAdmin(user) } : null;
}

/**
 * Who may change an entry's picks: its owner or an admin, and only while its season is active.
 * Past seasons are read-only for everyone.
 */
async function authorizeEntryEdit(participantId: number) {
  const user = await currentUser();
  if (!user) return { ok: false as const, error: 'Please log in' };
  const [row] = await db
    .select({ participant: participants, seasonActive: seasons.isActive })
    .from(participants)
    .innerJoin(seasons, eq(participants.seasonId, seasons.id))
    .where(eq(participants.id, participantId))
    .limit(1);
  if (!row) return { ok: false as const, error: 'Entry not found' };
  if (!row.seasonActive) return { ok: false as const, error: 'Past seasons are read-only' };
  if (row.participant.auth0Id !== user.sub && !user.admin) return { ok: false as const, error: 'Not your entry' };
  return { ok: true as const, user, participant: row.participant };
}

/** Entries in one season. */
export async function getParticipants(seasonId: number) {
  try {
    return await db.select().from(participants).where(eq(participants.seasonId, seasonId));
  } catch (error) {
    console.error('Failed to fetch participants:', error);
    throw new Error('Failed to fetch participants');
  }
}

export async function getParticipantById(id: number) {
  try {
    const result = await db
      .select()
      .from(participants)
      .where(eq(participants.id, id))
      .limit(1);
    
    return result[0] || null;
  } catch (error) {
    console.error('Failed to fetch participant:', error);
    return null;
  }
}

/** The logged-in user's entries in the active season (for the nav bar). */
export async function getMyActiveEntries(): Promise<{ id: number; name: string }[]> {
  try {
    const user = await currentUser();
    const season = user && (await getActiveSeason());
    if (!user || !season) return [];
    return await db
      .select({ id: participants.id, name: participants.name })
      .from(participants)
      .where(and(eq(participants.auth0Id, user.sub), eq(participants.seasonId, season.id)))
      .orderBy(participants.id);
  } catch (error) {
    console.error('Failed to fetch my entries:', error);
    return [];
  }
}

/**
 * Join the active season with a new entry owned by the logged-in user. People may have several
 * entries; joining closes when the first playoff game kicks off.
 */
export async function createEntry(name: string): Promise<{ success: true; id: number } | { success: false; error: string }> {
  try {
    const user = await currentUser();
    if (!user) return { success: false, error: 'Please log in to join' };
    const season = await getActiveSeason();
    if (!season) return { success: false, error: 'There is no season open yet' };
    if (!(await isJoinOpen(season))) return { success: false, error: `Joining ${season.name} closed at the first kickoff` };

    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2 || trimmed.length > 60) return { success: false, error: 'Entry names must be 2–60 characters' };

    const [taken] = await db
      .select({ id: participants.id })
      .from(participants)
      .where(and(eq(participants.seasonId, season.id), dsql`LOWER(${participants.name}) = LOWER(${trimmed})`))
      .limit(1);
    if (taken) return { success: false, error: `There is already an entry called "${trimmed}" this season` };

    const [created] = await db
      .insert(participants)
      .values({ seasonId: season.id, name: trimmed, email: user.email, auth0Id: user.sub })
      .returning({ id: participants.id });
    return { success: true, id: created.id };
  } catch (error) {
    console.error('Failed to create entry:', error);
    return { success: false, error: 'Failed to create entry' };
  }
}

/** Claim an unowned entry (one an admin added) in the active season for the logged-in user. */
export async function claimParticipantAccount(participantId: number) {
  try {
    const user = await currentUser();
    if (!user) return { success: false, error: 'Please log in' };

    const [row] = await db
      .select({ participant: participants, seasonActive: seasons.isActive })
      .from(participants)
      .innerJoin(seasons, eq(participants.seasonId, seasons.id))
      .where(eq(participants.id, participantId))
      .limit(1);

    if (!row) {
      return { success: false, error: 'Participant not found' };
    }
    if (!row.seasonActive) {
      return { success: false, error: 'Past seasons are read-only' };
    }
    if (row.participant.auth0Id) {
      return { success: false, error: 'This participant has already been claimed' };
    }

    await db
      .update(participants)
      .set({ auth0Id: user.sub, updatedAt: new Date() })
      .where(eq(participants.id, participantId));

    return { success: true };
  } catch (error) {
    console.error('Failed to claim account:', error);
    return { success: false, error: 'Failed to claim account' };
  }
}

export async function toggleHidePicksUntilLock(participantId: number, hidePicksUntilLock: boolean) {
  try {
    const auth = await authorizeEntryEdit(participantId);
    if (!auth.ok) return { success: false, error: auth.error };

    await db
      .update(participants)
      .set({ hidePicksUntilLock })
      .where(eq(participants.id, participantId));

    return { success: true };
  } catch (error) {
    console.error('Failed to update hide picks setting:', error);
    return { success: false, error: 'Failed to update setting' };
  }
}

export async function getRosterEntries(participantId: number, seasonId?: number) {
  try {
    const { sql } = await import('drizzle-orm');
    
    // Build where conditions
    const conditions = [eq(rosterEntries.participantId, participantId)];
    if (seasonId !== undefined) {
      conditions.push(eq(rosterEntries.seasonId, seasonId));
    }
    
    const entries = await db
      .select({
        id: rosterEntries.id,
        participantId: rosterEntries.participantId,
        seasonId: rosterEntries.seasonId,
        playerId: rosterEntries.playerId,
        playerName: rosterEntries.playerName,
        position: rosterEntries.position,
        week: rosterEntries.week,
        team: rosterEntries.team,
        gameId: rosterEntries.gameId,
        pickedTeam: rosterEntries.pickedTeam,
        // Include game spread for display purposes
        gameSpread: games.spread,
        gameHomeTeam: games.homeTeam,
        gameAwayTeam: games.awayTeam,
        // Calculate fantasy points via JOIN with player_game_stats and games
        fantasyPoints: sql<number | null>`
          CASE 
            WHEN ${rosterEntries.position} IN ('QB', 'RB', 'WR', 'FLEX') 
            THEN ${playerGameStats.fantasyPoints}
            WHEN ${rosterEntries.position} = 'TEAM' AND ${games.homeScore} IS NOT NULL AND ${games.awayScore} IS NOT NULL
            THEN 
              CASE
                WHEN ${rosterEntries.pickedTeam} = ${games.homeTeam} THEN
                  CASE 
                    WHEN (${games.homeScore} - ${games.awayScore}) + ${games.spread} > 0 THEN 4
                    ELSE 0
                  END
                WHEN ${rosterEntries.pickedTeam} = ${games.awayTeam} THEN
                  CASE 
                    WHEN (${games.awayScore} - ${games.homeScore}) + (-${games.spread}) > 0 THEN 4
                    ELSE 0
                  END
                ELSE 0
              END
            ELSE NULL
          END
        `,
        createdAt: rosterEntries.createdAt,
        updatedAt: rosterEntries.updatedAt,
        player: players,
      })
      .from(rosterEntries)
      .leftJoin(players, eq(rosterEntries.playerId, players.id))
      .leftJoin(playerGameStats, 
        and(
          eq(rosterEntries.playerId, playerGameStats.playerId),
          eq(rosterEntries.week, playerGameStats.week),
          eq(rosterEntries.seasonId, playerGameStats.seasonId)
        )
      )
      .leftJoin(games, eq(rosterEntries.gameId, games.id))
      .where(and(...conditions));
    
    return entries;
  } catch (error) {
    console.error('Failed to fetch roster entries:', error);
    return [];
  }
}

export async function getEligiblePlayers(participantId: number, position: string, seasonId: number, week: number) {
  try {
    const { players, games } = await import('@/app/lib/db/schema');
    const { inArray, and } = await import('drizzle-orm');
    
    // Get teams playing this week
    const weekGames = await db
      .select()
      .from(games)
      .where(and(
        eq(games.seasonId, seasonId),
        eq(games.week, week)
      ));
    
    const teamsPlaying = new Set<string>();
    weekGames.forEach(game => {
      teamsPlaying.add(game.homeTeam);
      teamsPlaying.add(game.awayTeam);
    });
    
    // If no games scheduled yet, return empty
    if (teamsPlaying.size === 0) {
      return [];
    }
    
    // Players this entry has already used this season (each player once per season)
    const usedEntries = await db
      .select()
      .from(rosterEntries)
      .where(and(eq(rosterEntries.participantId, participantId), eq(rosterEntries.seasonId, seasonId)));
    
    // Get player IDs that are already used
    const usedPlayerIds = usedEntries
      .filter(entry => entry.playerId)
      .map(entry => entry.playerId as number);
    
    // Define position eligibility
    let eligiblePositions: string[] = [];
    if (position === 'QB') {
      eligiblePositions = ['QB'];
    } else if (position === 'RB') {
      eligiblePositions = ['RB'];
    } else if (position === 'WR') {
      eligiblePositions = ['WR', 'TE'];
    } else if (position === 'FLEX') {
      eligiblePositions = ['RB', 'WR', 'TE'];
    } else if (position === 'TEAM') {
      // TEAM position would need special handling for defense/special teams
      // For now, return empty until we have defense data
      return [];
    }
    
    // Get all players matching eligible positions
    const allPlayers = await db
      .select()
      .from(players)
      .where(inArray(players.position, eligiblePositions));
    
    // Filter players by teams playing this week and exclude already used players
    return allPlayers.filter(p => 
      teamsPlaying.has(p.team) && !usedPlayerIds.includes(p.id)
    );
  } catch (error) {
    console.error('Failed to fetch eligible players:', error);
    return [];
  }
}

// Scoring rules
function calculateFantasyPoints(stats: {
  passingYards: number;
  passingTDs: number;
  passing2PtConversions: number;
  rushingYards: number;
  rushingTDs: number;
  rushing2PtConversions: number;
  receivingYards: number;
  receivingTDs: number;
  receiving2PtConversions: number;
}): number {
  let points = 0;
  
  // Passing: 1 pt per 25 yards (no fractional), 4 pts per TD, 1 pt per 2pt conversion
  points += Math.floor(stats.passingYards / 25);
  points += stats.passingTDs * 4;
  points += stats.passing2PtConversions * 1;
  
  // Rushing: 1 pt per 10 yards (no fractional), 6 pts per TD, 2 pts per 2pt conversion
  points += Math.floor(stats.rushingYards / 10);
  points += stats.rushingTDs * 6;
  points += stats.rushing2PtConversions * 2;
  
  // Receiving: 1 pt per 10 yards (no fractional), 6 pts per TD, 2 pts per 2pt conversion
  points += Math.floor(stats.receivingYards / 10);
  points += stats.receivingTDs * 6;
  points += stats.receiving2PtConversions * 2;
  
  return points;
}

// NOTE: Helper functions for calculating team spread points and recalculating entry points
// have been removed. Fantasy points are now calculated dynamically via SQL JOINs in
// getRosterEntries() and getAllParticipantsScores()

export async function updateRosterEntry(
  entryId: number, 
  playerId: number | null, 
  playerName: string,
  gameId?: number | null,
  pickedTeam?: string | null
) {
  try {
    console.log('updateRosterEntry called:', { entryId, playerId, playerName, gameId, pickedTeam });

    const [existingEntry] = await db
      .select()
      .from(rosterEntries)
      .where(eq(rosterEntries.id, entryId))
      .limit(1);
    if (!existingEntry) return { success: false, error: 'Pick not found' };

    // Owner or admin, active season only; once a week locks only an admin may change it
    const auth = await authorizeEntryEdit(existingEntry.participantId);
    if (!auth.ok) return { success: false, error: auth.error };
    if (!auth.user.admin && (await isWeekLocked(existingEntry.seasonId, existingEntry.week))) {
      return { success: false, error: 'This week is locked' };
    }

    const result = await db
      .update(rosterEntries)
      .set({ 
        playerId,
        playerName,
        gameId: gameId ?? null,
        pickedTeam: pickedTeam ?? null,
        updatedAt: new Date()
      })
      .where(eq(rosterEntries.id, entryId))
      .returning();

    console.log('Database update result:', result);

    // Fantasy points no longer need to be recalculated here - they're calculated
    // dynamically via SQL JOINs when fetching roster entries

    return { success: true };
  } catch (error) {
    console.error('Failed to update roster entry:', error);
    return { success: false, error: 'Failed to update roster entry' };
  }
}

/** Creates an entry's empty pick slots in its own season (active seasons only; no-op if they exist). */
export async function initializeRosterEntries(participantId: number) {
  try {
    const [row] = await db
      .select({ seasonId: participants.seasonId, seasonActive: seasons.isActive })
      .from(participants)
      .innerJoin(seasons, eq(participants.seasonId, seasons.id))
      .where(eq(participants.id, participantId))
      .limit(1);
    if (!row) return { success: false, error: 'Entry not found' };
    if (!row.seasonActive) return { success: false, error: 'Past seasons are read-only' };

    const [existing] = await db
      .select({ id: rosterEntries.id })
      .from(rosterEntries)
      .where(and(eq(rosterEntries.participantId, participantId), eq(rosterEntries.seasonId, row.seasonId)))
      .limit(1);
    if (existing) return { success: true };

    const positions = ['QB', 'RB', 'WR', 'FLEX', 'TEAM'];
    await db.insert(rosterEntries).values(
      positions.flatMap((position) =>
        WEEKS.map((week) => ({
          participantId,
          seasonId: row.seasonId,
          position,
          week,
          playerName: '',
          playerId: null,
          team: null,
        })),
      ),
    );

    return { success: true };
  } catch (error) {
    console.error('Failed to initialize roster entries:', error);
    return { success: false, error: 'Failed to initialize roster entries' };
  }
}

export async function getWeekLockTimes(seasonId: number) {
  try {
    const { games } = await import('@/app/lib/db/schema');
    const { min } = await import('drizzle-orm');
    
    // Get the earliest game time for each week
    const lockTimes = await db
      .select({
        week: games.week,
        lockTime: min(games.gameTime),
      })
      .from(games)
      .where(eq(games.seasonId, seasonId))
      .groupBy(games.week);
    
    return lockTimes;
  } catch (error) {
    console.error('Failed to fetch week lock times:', error);
    return [];
  }
}

export async function isWeekLocked(seasonId: number, week: number): Promise<boolean> {
  try {
    const lockTimes = await getWeekLockTimes(seasonId);
    const weekLockTime = lockTimes.find(lt => lt.week === week)?.lockTime;
    
    if (!weekLockTime) {
      return false; // No games for this week yet, not locked
    }
    
    return new Date() >= new Date(weekLockTime);
  } catch (error) {
    console.error('Failed to check week lock status:', error);
    return false;
  }
}

export async function getParticipantWeeklyScores(participantId: number, seasonId: number) {
  try {
    const { sql, and } = await import('drizzle-orm');
    
    const weeklyTotals = await db
      .select({
        week: rosterEntries.week,
        totalPoints: sql<number>`
          COALESCE(
            SUM(
              CASE 
                WHEN ${rosterEntries.position} IN ('QB', 'RB', 'WR', 'FLEX') 
                THEN COALESCE(${playerGameStats.fantasyPoints}, 0)
                WHEN ${rosterEntries.position} = 'TEAM' AND ${games.homeScore} IS NOT NULL AND ${games.awayScore} IS NOT NULL
                THEN 
                  CASE
                    WHEN ${rosterEntries.pickedTeam} = ${games.homeTeam} THEN
                      CASE 
                        WHEN (${games.homeScore} - ${games.awayScore}) + ${games.spread} > 0 THEN 4
                        ELSE 0
                      END
                    WHEN ${rosterEntries.pickedTeam} = ${games.awayTeam} THEN
                      CASE 
                        WHEN (${games.awayScore} - ${games.homeScore}) + (-${games.spread}) > 0 THEN 4
                        ELSE 0
                      END
                    ELSE 0
                  END
                ELSE 0
              END
            ),
            0
          )
        `,
      })
      .from(rosterEntries)
      .leftJoin(playerGameStats, 
        and(
          eq(rosterEntries.playerId, playerGameStats.playerId),
          eq(rosterEntries.week, playerGameStats.week),
          eq(rosterEntries.seasonId, playerGameStats.seasonId)
        )
      )
      .leftJoin(games, eq(rosterEntries.gameId, games.id))
      .where(and(
        eq(rosterEntries.participantId, participantId),
        eq(rosterEntries.seasonId, seasonId)
      ))
      .groupBy(rosterEntries.week);
    
    return weeklyTotals;
  } catch (error) {
    console.error('Failed to fetch weekly scores:', error);
    return [];
  }
}

export async function getAllParticipantsScores(seasonId: number) {
  try {
    const { sql } = await import('drizzle-orm');
    
    // Join roster entries with player_game_stats to calculate points
    // For player positions (QB/RB/WR/FLEX), get fantasy points from player_game_stats
    // For TEAM position, calculate spread-based points from games table
    const scores = await db
      .select({
        participantId: rosterEntries.participantId,
        week: rosterEntries.week,
        totalPoints: sql<number>`
          COALESCE(
            SUM(
              CASE 
                WHEN ${rosterEntries.position} IN ('QB', 'RB', 'WR', 'FLEX') 
                THEN COALESCE(${playerGameStats.fantasyPoints}, 0)
                WHEN ${rosterEntries.position} = 'TEAM' AND ${games.homeScore} IS NOT NULL AND ${games.awayScore} IS NOT NULL
                THEN 
                  CASE
                    WHEN ${rosterEntries.pickedTeam} = ${games.homeTeam} THEN
                      CASE 
                        WHEN (${games.homeScore} - ${games.awayScore}) + ${games.spread} > 0 THEN 4
                        ELSE 0
                      END
                    WHEN ${rosterEntries.pickedTeam} = ${games.awayTeam} THEN
                      CASE 
                        WHEN (${games.awayScore} - ${games.homeScore}) + (-${games.spread}) > 0 THEN 4
                        ELSE 0
                      END
                    ELSE 0
                  END
                ELSE 0
              END
            ),
            0
          )
        `,
      })
      .from(rosterEntries)
      .leftJoin(playerGameStats, 
        and(
          eq(rosterEntries.playerId, playerGameStats.playerId),
          eq(rosterEntries.week, playerGameStats.week),
          eq(rosterEntries.seasonId, playerGameStats.seasonId)
        )
      )
      .leftJoin(games, eq(rosterEntries.gameId, games.id))
      .where(eq(rosterEntries.seasonId, seasonId))
      .groupBy(rosterEntries.participantId, rosterEntries.week);
    
    return scores;
  } catch (error) {
    console.error('Failed to fetch all participant scores:', error);
    return [];
  }
}

export async function getPlayerStatsForWeek(seasonId: number, week: number) {
  try {
    const { sql } = await import('drizzle-orm');
    
    // Get all unique players who were rostered for this week
    const rosteredPlayers = await db
      .select({
        playerId: rosterEntries.playerId,
        playerName: players.name,
        position: players.position,
        team: players.team,
        rosterCount: sql<number>`COUNT(DISTINCT ${rosterEntries.participantId})`,
      })
      .from(rosterEntries)
      .leftJoin(players, eq(rosterEntries.playerId, players.id))
      .where(
        and(
          eq(rosterEntries.seasonId, seasonId),
          eq(rosterEntries.week, week)
        )
      )
      .groupBy(
        rosterEntries.playerId,
        players.name,
        players.position,
        players.team
      );

    // Filter out NULL player IDs and get stats for valid players
    const playerIds = rosteredPlayers
      .map(p => p.playerId)
      .filter((id): id is number => id !== null);
    
    if (playerIds.length === 0) {
      return [];
    }

    const { inArray } = await import('drizzle-orm');
    
    const stats = await db
      .select()
      .from(playerGameStats)
      .where(
        and(
          eq(playerGameStats.seasonId, seasonId),
          eq(playerGameStats.week, week),
          inArray(playerGameStats.playerId, playerIds)
        )
      );

    // Combine roster info with stats (filter out NULL player IDs)
    const result = rosteredPlayers
      .filter(player => player.playerId !== null)
      .map(player => {
        const playerStats = stats.find(s => s.playerId === player.playerId);
        
        return {
          playerId: player.playerId!,
          playerName: player.playerName || 'Unknown',
          position: player.position || 'N/A',
          team: player.team || 'N/A',
          rosterCount: player.rosterCount,
          passingYards: playerStats?.passingYards || null,
          passingTDs: playerStats?.passingTDs || null,
          passing2PtConversions: playerStats?.passing2PtConversions || null,
          rushingYards: playerStats?.rushingYards || null,
          rushingTDs: playerStats?.rushingTDs || null,
          rushing2PtConversions: playerStats?.rushing2PtConversions || null,
          receivingYards: playerStats?.receivingYards || null,
          receivingTDs: playerStats?.receivingTDs || null,
          receiving2PtConversions: playerStats?.receiving2PtConversions || null,
          fantasyPoints: playerStats?.fantasyPoints || null,
        };
      });

    return result;
  } catch (error) {
    console.error('Failed to fetch player stats for week:', error);
    return [];
  }
}

export async function getPickCompletionStatus(seasonId: number) {
  try {
    const { sql, count } = await import('drizzle-orm');
    const TOTAL_PICKS = 5; // QB, RB, WR, FLEX, TEAM
    
    // Get all roster entries for the season with non-empty picks in a single query
    const result = await db
      .select({
        participantId: rosterEntries.participantId,
        week: rosterEntries.week,
        completedPicks: count(),
      })
      .from(rosterEntries)
      .where(
        and(
          eq(rosterEntries.seasonId, seasonId),
          sql`(
            (${rosterEntries.playerName} IS NOT NULL AND TRIM(${rosterEntries.playerName}) != '') 
            OR 
            (${rosterEntries.pickedTeam} IS NOT NULL AND TRIM(${rosterEntries.pickedTeam}) != '')
          )`
        )
      )
      .groupBy(rosterEntries.participantId, rosterEntries.week);
    
    // Create a complete grid for all participants and weeks (skip week 4 - Pro Bowl)
    const allParticipants = await db
      .select({ id: participants.id })
      .from(participants)
      .where(eq(participants.seasonId, seasonId));

    const completeResult = [];
    for (const participant of allParticipants) {
      for (const week of WEEKS) {
        const entry = result.find(
          r => r.participantId === participant.id && r.week === week
        );
        completeResult.push({
          participantId: participant.id,
          week,
          completedPicks: entry?.completedPicks || 0,
          totalPicks: TOTAL_PICKS,
        });
      }
    }
    
    return completeResult;
  } catch (error) {
    console.error('Failed to fetch pick completion status:', error);
    return [];
  }
}
