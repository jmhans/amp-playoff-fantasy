import { redirect } from 'next/navigation';
import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';
import { loginUrl } from '@actfan/shared/paths';
import FixPointsClient from './FixPointsClient';

export default async function FixPointsPage() {
  const session = await auth0.getSession();
  if (!session?.user) redirect(loginUrl('/admin/fix-points'));
  if (!isAdmin(session.user)) redirect('/');
  return <FixPointsClient />;
}
