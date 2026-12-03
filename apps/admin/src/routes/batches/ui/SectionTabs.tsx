import { NavLink } from 'react-router';
import { focusRing } from './classes';

const tabs = [
  { to: '/batches', label: 'Allocation queue', end: true },
  { to: '/batches/all', label: 'Batches', end: true },
] as const;

/**
 * Moves between the section's two lists. NavLink marks the current one with aria-current="page".
 * TODO(BKZ-06): candidate to share as the UI kit's tab bar.
 */
export function SectionTabs() {
  return (
    <nav aria-label="Bucket lists and batches" className="border-b border-sand">
      <ul className="flex gap-2">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `-mb-px inline-flex min-h-11 items-center border-b-2 px-4 text-button font-bold ${focusRing} ${
                  isActive
                    ? 'border-forest text-forest'
                    : 'border-transparent text-muted hover:text-ink'
                }`
              }
            >
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
