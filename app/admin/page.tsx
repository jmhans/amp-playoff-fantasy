import Link from 'next/link';
import { auth0 } from '@/app/lib/auth0';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/app/lib/auth-utils';
import { loginUrl } from '@actfan/shared/paths';
import AdminHeader from './AdminHeader';

export default async function AdminPage() {
  const session = await auth0.getSession();
  
  if (!session?.user) {
    redirect(loginUrl('/admin'));
  }

  const userIsAdmin = isAdmin(session.user);

  if (!userIsAdmin) {
    return (
      <main>
        <AdminHeader title="Admin" back={false} />
        <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-6 text-center">
          <p className="text-red-800 dark:text-red-200 font-medium">Access Denied</p>
          <p className="mt-2 text-gray-600 dark:text-gray-400">You need admin privileges to access this page.</p>
        </div>
      </main>
    );
  }

  return (
    <main>
      <AdminHeader title="Admin" back={false} />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Seasons Card */}
        <Link
          href="/admin/seasons"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-orange-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100 text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-orange-600">
                Seasons
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                New season, setup checklist, entries
              </p>
            </div>
          </div>
        </Link>

        {/* Sync Players Card */}
        <Link
          href="/admin/sync-players"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-blue-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-blue-600">
                Sync Players
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Import from ESPN API
              </p>
            </div>
          </div>
        </Link>

        {/* Manage Spreads Card */}
        <Link
          href="/admin/spreads"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-blue-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-green-600 group-hover:bg-green-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-green-600">
                Manage Spreads
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Set game spreads by week
              </p>
            </div>
          </div>
        </Link>

        {/* Update Stats Card */}
        <Link
          href="/admin/stats"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-blue-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-purple-600">
                Update Stats
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Fetch live game stats
              </p>
            </div>
          </div>
        </Link>

        {/* Manage Projections Card */}
        <Link
          href="/admin/projections"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-blue-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100 text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-orange-600">
                Manage Projections
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Upload weekly projections
              </p>
            </div>
          </div>
        </Link>

        {/* Fix Team Points Card */}
        <Link
          href="/admin/fix-points"
          className="group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm transition-all hover:border-red-500 hover:shadow-md"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-red-100 text-red-600 group-hover:bg-red-600 group-hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-red-600">
                Fix Team Points
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Reset premature spread scores
              </p>
            </div>
          </div>
        </Link>
      </div>
    </main>
  );
}
