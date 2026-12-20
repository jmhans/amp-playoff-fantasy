import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';
import { redirect } from 'next/navigation';
import AdminHeader from '../AdminHeader';
import StatsUpdater from './StatsUpdater';

export default async function AdminStatsPage() {
  const session = await auth0.getSession();
  
  if (!session?.user || !isAdmin(session.user)) {
    redirect('/');
  }

  return (
    <main>
      <AdminHeader title="Update Stats" description="Fetch player stats from ESPN for a week of the active season." />
      <div className="max-w-2xl">
        <StatsUpdater />
      </div>
    </main>
  );
}
