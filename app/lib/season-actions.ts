'use server';

import { revalidatePath } from 'next/cache';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/app/lib/db';
import { participants, seasons } from '@/app/lib/db/schema';
import { sessionIsAdmin } from '@/app/lib/require-admin';
import { getActiveSeason } from '@/app/lib/seasons';

type Result = { success: true; message?: string } | { success: false; error: string };

const ADMINS_ONLY: Result = { success: false, error: 'Admins only' };

/** Adds a season (not active yet). `year` is the NFL season: 2026 = playoffs in Jan–Feb 2027. */
export async function createSeason(year: number, name: string): Promise<Result> {
  if (!(await sessionIsAdmin())) return ADMINS_ONLY;
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return { success: false, error: 'Enter a 4-digit year' };
  const label = name.trim() || `${year} Playoffs`;
  const [exists] = await db.select({ id: seasons.id }).from(seasons).where(eq(seasons.year, year)).limit(1);
  if (exists) return { success: false, error: `Season ${year} already exists` };
  await db.insert(seasons).values({ year, name: label, isActive: false });
  revalidatePath('/admin/seasons');
  return { success: true, message: `Created ${label}` };
}

/**
 * Makes one season the current one. Every page, the cron job and the stats tools follow the active
 * season; the others become history (read-only). One statement, so there is never zero or two.
 */
export async function setActiveSeason(seasonId: number): Promise<Result> {
  if (!(await sessionIsAdmin())) return ADMINS_ONLY;
  const [target] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!target) return { success: false, error: 'Season not found' };
  await db.update(seasons).set({ isActive: sql`${seasons.id} = ${seasonId}` });
  revalidatePath('/', 'layout');
  return { success: true, message: `${target.name} is now the active season` };
}

/** Adds an unclaimed entry to the active season, for someone who will claim it (or never logs in). */
export async function adminAddEntry(name: string, email: string): Promise<Result> {
  if (!(await sessionIsAdmin())) return ADMINS_ONLY;
  const season = await getActiveSeason();
  if (!season) return { success: false, error: 'No active season' };
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 60) return { success: false, error: 'Entry names must be 2–60 characters' };
  const [taken] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(sql`${participants.seasonId} = ${season.id} AND LOWER(${participants.name}) = LOWER(${trimmed})`)
    .limit(1);
  if (taken) return { success: false, error: `There is already an entry called "${trimmed}" this season` };
  await db.insert(participants).values({ seasonId: season.id, name: trimmed, email: email.trim() || null });
  revalidatePath('/admin/seasons');
  revalidatePath('/participants');
  return { success: true, message: `Added "${trimmed}" to ${season.name}` };
}
