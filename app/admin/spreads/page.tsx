import { auth0 } from '@/app/lib/auth0';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/app/lib/auth-utils';
import SpreadsManager from './SpreadsManager';
import AdminHeader from '../AdminHeader';
import { loginUrl } from '@actfan/shared/paths';

export default async function SpreadsPage() {
  const session = await auth0.getSession();
  
  if (!session?.user) {
    redirect(loginUrl('/admin/spreads'));
  }

  if (!isAdmin(session.user)) {
    redirect('/');
  }

  return (
    <main>
      <AdminHeader
        title="Manage Game Spreads"
        description="Load a week's games from ESPN and enter each spread as the home team's line (home favored by 3 → -3; home getting 3 → 3). Saving also sets that week's lock time."
      />
      <SpreadsManager />
    </main>
  );
}
