import { redirect } from 'next/navigation';
import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';
import { loginUrl } from '@actfan/shared/paths';
import ProjectionsClient from './ProjectionsClient';

export default async function ProjectionsPage() {
  const session = await auth0.getSession();
  if (!session?.user) redirect(loginUrl('/admin/projections'));
  if (!isAdmin(session.user)) redirect('/');
  return <ProjectionsClient />;
}
