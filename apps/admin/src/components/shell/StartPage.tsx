import { Navigate } from 'react-router';
import { useSession } from '../../lib/auth/session';
import { canAccess } from '../../lib/permissions';
import { ForbiddenPage } from '../../pages/ForbiddenPage';
import type { AdminRoute } from '../../router/defineRoute';

/** `/` opens the first section the user's role may see (the dashboard for both roles today). */
export function StartPage({ sections }: { sections: readonly AdminRoute[] }) {
  const { user } = useSession();
  const first = sections.find((section) => canAccess(user?.role, section.roles));

  return first ? <Navigate to={`/${first.path}`} replace /> : <ForbiddenPage />;
}
