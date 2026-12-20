'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createEntry } from '@/app/lib/actions';
import { loginHref } from '@actfan/shared/paths';

interface JoinPanelProps {
  seasonName: string;
  isLoggedIn: boolean;
  /** Names of the user's entries from the previous season that aren't in this season yet. */
  returningNames: string[];
  myEntryCount: number;
  deadline: string | null;
}

/** "Join the season" box on the active season's standings, shown until the first kickoff. */
export default function JoinPanel({ seasonName, isLoggedIn, returningNames, myEntryCount, deadline }: JoinPanelProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const join = async (entryName: string) => {
    setBusy(true);
    setError('');
    const result = await createEntry(entryName);
    if (result.success) {
      router.push(`/picks/${result.id}`);
    } else {
      setError(result.error);
      setBusy(false);
    }
  };

  const deadlineText = deadline
    ? `Joining closes at the first kickoff: ${new Date(deadline).toLocaleString('en-US', {
        timeZone: 'America/Chicago',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      })}.`
    : 'Joining closes at the first playoff kickoff.';

  return (
    <section className="rounded-lg border border-orange-300 dark:border-orange-700 bg-orange-50 dark:bg-orange-900/20 p-4 space-y-3">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {myEntryCount > 0 ? `Add another entry to ${seasonName}` : `Join ${seasonName}`}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {deadlineText} You can have more than one entry.
        </p>
      </div>

      {!isLoggedIn ? (
        <a
          href={loginHref('/participants')}
          className="inline-block rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
        >
          Log in to join
        </a>
      ) : (
        <>
          {returningNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-300">Bring back last season&apos;s:</span>
              {returningNames.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy}
                  onClick={() => join(n)}
                  className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) join(name);
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={returningNames.length > 0 ? 'Or a new entry name' : 'Entry name'}
              maxLength={60}
              className="flex-1 min-w-[12rem] rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="rounded-lg bg-gray-900 dark:bg-gray-100 px-4 py-1.5 text-sm font-medium text-white dark:text-gray-900 disabled:opacity-50"
            >
              {busy ? 'Joining…' : 'Join'}
            </button>
          </form>
        </>
      )}
      {error && <p className="text-sm text-red-700 dark:text-red-400">{error}</p>}
    </section>
  );
}
