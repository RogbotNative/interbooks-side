import { Button } from '@bookz/ui';
import { roleLabels, type AdminRole } from '../../lib/auth/roles';
import { useSession } from '../../lib/auth/session';
import { ADMIN_TITLE } from '../../lib/useDocumentTitle';
import { isMockMode } from '../../mocks/mockMode';
import { MockDataBadge } from './MockDataBadge';

/** Role badges use the UI kit's status tones: success for Super Admin, neutral for Staff. */
const roleBadgeClass: Record<AdminRole, string> = {
  SUPER_ADMIN: 'bg-green-soft text-forest',
  STAFF: 'bg-sand-soft text-ink',
};

/**
 * The bar above every admin page: the page title (with a "Mock data" badge in mock mode), who is
 * signed in, and Sign out.
 */
export function Header({ title }: { title: string | null }) {
  const { user, signOut } = useSession();

  return (
    <header className="flex min-h-18 items-center justify-between gap-6 border-b border-sand bg-surface px-8 py-3">
      <div className="flex items-center gap-3">
        <h1 className="font-serif text-heading text-ink">{title ?? ADMIN_TITLE}</h1>
        {/* The inline checks let a production build drop the badge entirely. */}
        {(import.meta.env.DEV || __DEMO_BUILD__) && isMockMode() ? <MockDataBadge /> : null}
      </div>

      {user ? (
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-body font-semibold text-ink">{user.name}</p>
            <p className="text-caption text-muted">{user.email}</p>
          </div>
          <span
            className={`rounded-pill px-2.5 py-1 text-caption font-bold ${roleBadgeClass[user.role]}`}
          >
            {roleLabels[user.role]}
          </span>
          <Button
            label="Sign out"
            variant="secondary"
            // The app has already forgotten the user; a failed sign-out call changes nothing here.
            onPress={() => void signOut().catch(() => undefined)}
          />
        </div>
      ) : null}
    </header>
  );
}
