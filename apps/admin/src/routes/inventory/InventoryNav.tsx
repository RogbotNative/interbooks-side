import { Link, useLocation } from 'react-router';

interface InventoryLink {
  to: string;
  label: string;
  isCurrent: (pathname: string) => boolean;
}

/** The inventory's own pages. BKZ-16 adds "Import" here. */
const links: InventoryLink[] = [
  {
    to: '/inventory',
    label: 'Titles',
    isCurrent: (pathname) => pathname === '/inventory' || pathname.startsWith('/inventory/titles'),
  },
  {
    to: '/inventory/copies',
    label: 'Copies',
    isCurrent: (pathname) => pathname === '/inventory/copies',
  },
  {
    to: '/inventory/categories',
    label: 'Categories and tags',
    isCurrent: (pathname) => pathname === '/inventory/categories',
  },
];

/** Tabs across the top of every inventory page; the current one is marked for screen readers. */
export function InventoryNav() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '');

  return (
    <nav aria-label="Inventory" className="mb-6 border-b border-sand">
      <ul className="flex gap-2">
        {links.map((link) => {
          const current = link.isCurrent(path);
          return (
            <li key={link.to}>
              <Link
                to={link.to}
                aria-current={current ? 'page' : undefined}
                className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-body font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                  current
                    ? 'border-forest text-forest'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
