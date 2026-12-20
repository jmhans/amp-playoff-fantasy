import { NextRequest, NextResponse } from 'next/server';
import { sessionIsAdmin } from '@/app/lib/require-admin';
import { getActiveSeason } from '@/app/lib/seasons';
import { db } from '@/app/lib/db';
import { games, rosterEntries } from '@/app/lib/db/schema';
import { eq, and, inArray } from 'drizzle-orm';

// One-time fix to reset team fantasy points for non-final games
export async function POST(request: NextRequest) {
  if (!(await sessionIsAdmin())) {
    return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  }
  try {
    const body = await request.json();
    const week = body.week;
    // Admin tools send only the week; the cron and the standings refresh name the season.
    const seasonId: number | undefined = body.seasonId ?? (await getActiveSeason())?.id;
    
    if (!seasonId || !week) {
      return NextResponse.json({ error: 'Missing seasonId or week' }, { status: 400 });
    }

    console.log(`[Fix Team Points] Resetting team points for non-final games in Season ${seasonId}, Week ${week}`);

    // Get all games for this week that are NOT final
    const weekGames = await db
      .select()
      .from(games)
      .where(and(
        eq(games.seasonId, seasonId),
        eq(games.week, week)
      ));

    const nonFinalGameIds = weekGames
      .filter(g => {
        // Check for various final status formats
        const isFinal = g.status === 'STATUS_FINAL' || 
                        g.status === 'Final' || 
                        g.status === 'final' ||
                        (g.status && g.status.includes('FINAL'));
        return !isFinal;
      })
      .map(g => g.id);

    if (nonFinalGameIds.length === 0) {
      return NextResponse.json({ 
        message: 'No non-final games found - fantasy points calculated dynamically',
        gamesChecked: weekGames.length 
      });
    }

    console.log(`[Fix Team Points] Found ${nonFinalGameIds.length} non-final games`);

    // NOTE: Fantasy points are now calculated dynamically via SQL JOINs.
    // No need to reset stored values. This endpoint kept for backward compatibility.

    return NextResponse.json({
      success: true,
      message: 'Fantasy points calculated dynamically - no reset needed',
      nonFinalGames: nonFinalGameIds.length,
      totalGames: weekGames.length,
    });
  } catch (error) {
    console.error('Error fixing team points:', error);
    return NextResponse.json(
      { error: 'Failed to fix team points' },
      { status: 500 }
    );
  }
}
