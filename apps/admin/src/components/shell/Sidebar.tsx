import { BRAND_NAME } from '@bookz/ui';
import { NavLink } from 'react-router';
import { useSession } from '../../lib/auth/session';
import type { AdminRoute } from '../../router/defineRoute';
import { navFor } from '../../router/nav';
import { ApiStatus } from './ApiStatus';

const linkBase =
  'relative flex min-h-11 items-center rounded-md pl-5 pr-3 text-body ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber';

/** The forest sidebar: only the sections the signed-in role may open, in their groups. */
export function Sidebar({ sections }: { sections: readonly AdminRoute[] }) {
  const { user } = useSession();
  const groups = navFor(user?.role, sections);

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-forest">
      <div className="px-6 pb-6 pt-7">
        <p className="font-serif text-title text-white">{BRAND_NAME}</p>
        <p className="mt-1 text-label uppercase text-sage">Admin</p>
      </div>

      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 pb-6">
        {groups.map((group) => (
          <div key={group.group} className="mb-5">
            <h2 id={`nav-${group.group}`} className="px-5 pb-1 text-label uppercase text-sage">
              {group.label}
            </h2>
            <ul aria-labelledby={`nav-${group.group}`}>
              {group.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `${linkBase} ${isActive ? 'font-bold text-white' : 'text-sage hover:text-white'}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 left-1.5 w-1 rounded-pill bg-amber"
                          />
                        ) : null}
                        {item.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sage/30 px-6 py-4">
        <ApiStatus />
      </div>
    </aside>
  );
}
