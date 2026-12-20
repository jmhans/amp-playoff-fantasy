import Link from 'next/link';
import type { Season } from '@/app/lib/seasons';

/**
 * Pills for choosing which season a page shows. The active season links to the bare page; past
 * seasons add `?season=<year>`. Shows nothing when there is only one season.
 */
export default function SeasonSwitcher({
  seasons,
  current,
  basePath,
  extraQuery = '',
}: {
  seasons: Season[];
  current: Season;
  basePath: string;
  extraQuery?: string;
}) {
  if (seasons.length < 2) return null;
  return (
    <nav aria-label="Season" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-gray-500 dark:text-gray-400">Season:</span>
      {seasons.map((s) => {
        const query = [s.isActive ? '' : `season=${s.year}`, extraQuery].filter(Boolean).join('&');
        const selected = s.id === current.id;
        return (
          <Link
            key={s.id}
            href={query ? `${basePath}?${query}` : basePath}
            aria-current={selected ? 'page' : undefined}
            className={`rounded-full px-3 py-1 border transition-colors ${
              selected
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-orange-500'
            }`}
          >
            {s.name}
            {s.isActive && !selected ? ' (current)' : ''}
          </Link>
        );
      })}
    </nav>
  );
}
