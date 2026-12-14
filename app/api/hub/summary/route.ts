import { NextResponse } from 'next/server';
import { auth0 } from '@/app/lib/auth0';
import { hubSummaryFor } from '@/app/lib/hub-summary';

export const dynamic = 'force-dynamic';

/** The logged-in user's teams for the actfansports "My games" dashboard (see hubSummaryFor). */
export async function GET() {
  const session = await auth0.getSession();
  if (!session?.user) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  return NextResponse.json(await hubSummaryFor(session.user.sub));
}
