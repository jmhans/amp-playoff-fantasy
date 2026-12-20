import { auth0 } from '@/app/lib/auth0';
import { isAdmin } from '@/app/lib/auth-utils';

/** For server actions: true only when the session belongs to a Playoff Fantasy admin. */
export async function sessionIsAdmin(): Promise<boolean> {
  const session = await auth0.getSession();
  return isAdmin(session?.user);
}
