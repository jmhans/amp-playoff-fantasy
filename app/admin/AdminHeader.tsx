import Link from 'next/link';

/** The heading on every admin page: a "← Admin" link on sub-pages, then the title. */
export default function AdminHeader({
  title,
  description,
  back = true,
}: {
  title: string;
  description?: React.ReactNode;
  back?: boolean;
}) {
  return (
    <header className="mb-6 space-y-1">
      {back && (
        <Link href="/admin" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
          ← Admin
        </Link>
      )}
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{title}</h1>
      {description && <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>}
    </header>
  );
}
