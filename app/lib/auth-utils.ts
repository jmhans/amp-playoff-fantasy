import { isGameAdmin } from '@actfan/shared/roles';

/** Playoff Fantasy admin (role fpf_admin) — admins are per game on actfansports. */
export function isAdmin(user: Record<string, unknown> | undefined): boolean {
  return isGameAdmin(user, 'playoffs');
}
