'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createSeason, setActiveSeason, adminAddEntry } from '@/app/lib/season-actions';

interface SeasonRow {
  id: number;
  year: number;
  name: string;
  isActive: boolean;
  entries: number;
}

const input =
  'rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-1.5 text-sm';
const button =
  'rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50';

export default function SeasonsAdmin({ seasons, suggestedYear }: { seasons: SeasonRow[]; suggestedYear: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [year, setYear] = useState(String(suggestedYear));
  const [name, setName] = useState('');
  const [entryName, setEntryName] = useState('');
  const [entryEmail, setEntryEmail] = useState('');
  const active = seasons.find((s) => s.isActive);

  const run = (action: () => Promise<{ success: boolean; message?: string; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result.success ? { ok: true, text: result.message ?? 'Done' } : { ok: false, text: result.error ?? 'Failed' });
      if (result.success) {
        after?.();
        router.refresh();
      }
    });

  return (
    <div className="space-y-8">
      {message && (
        <p className={`rounded-lg p-3 text-sm ${message.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Seasons</h2>
        <table className="min-w-full text-sm">
          <thead className="text-left text-gray-500">
            <tr>
              <th className="py-1 pr-4">Year</th>
              <th className="py-1 pr-4">Name</th>
              <th className="py-1 pr-4">Entries</th>
              <th className="py-1" />
            </tr>
          </thead>
          <tbody>
            {seasons.map((s) => (
              <tr key={s.id} className="border-t border-gray-200 dark:border-gray-700">
                <td className="py-2 pr-4">{s.year}</td>
                <td className="py-2 pr-4">{s.name}</td>
                <td className="py-2 pr-4">{s.entries}</td>
                <td className="py-2">
                  {s.isActive ? (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Active</span>
                  ) : (
                    <button
                      className={button}
                      disabled={pending}
                      onClick={() => {
                        if (confirm(`Make ${s.name} the active season? ${active ? `${active.name} becomes read-only history.` : ''}`)) {
                          run(() => setActiveSeason(s.id));
                        }
                      }}
                    >
                      Make active
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => createSeason(parseInt(year, 10), name), () => setName(''));
          }}
        >
          <label className="flex flex-col text-xs text-gray-500">
            NFL season year
            <input className={`${input} w-24`} value={year} onChange={(e) => setYear(e.target.value)} inputMode="numeric" />
          </label>
          <label className="flex flex-col text-xs text-gray-500">
            Name
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder={`${year} Playoffs`} />
          </label>
          <button className={button} disabled={pending}>
            Add season
          </button>
        </form>
        <p className="text-xs text-gray-500">
          The year is the regular season: 2026 means the playoffs played in January–February 2027.
        </p>
      </section>

      {active && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Add an entry to {active.name}</h2>
          <p className="text-sm text-gray-500">
            For someone who won&apos;t join themselves. It appears unclaimed; they can claim it after logging in.
          </p>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => adminAddEntry(entryName, entryEmail), () => {
                setEntryName('');
                setEntryEmail('');
              });
            }}
          >
            <input className={input} value={entryName} onChange={(e) => setEntryName(e.target.value)} placeholder="Entry name" />
            <input className={input} value={entryEmail} onChange={(e) => setEntryEmail(e.target.value)} placeholder="Email (optional)" />
            <button className={button} disabled={pending || !entryName.trim()}>
              Add entry
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
