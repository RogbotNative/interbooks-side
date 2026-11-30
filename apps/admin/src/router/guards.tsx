/**
 * Route guards. They decide what the admin app shows; the API enforces the same roles on every
 * endpoint (AGENTS.md hard rule 2), so a guard is never the only protection.
 */
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { FullPageMessage } from '../components/shell/FullPageMessage';
import type { AdminRole } from '../lib/auth/roles';
import { useSession } from '../lib/auth/session';
import { canAccess } from '../lib/permissions';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { returnPathFrom, type LoginState } from './returnPath';

/** Signed-out visitors go to /login, which brings them back here after they sign in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, endReason } = useSession();
  const location = useLocation();

  if (status === 'loading') return <FullPageMessage>Loading…</FullPageMessage>;
  if (status !== 'signedIn') {
    // After a deliberate sign-out, signing in again starts fresh rather than returning here.
    const state: LoginState | undefined =
      endReason === 'signedOut'
        ? undefined
        : { from: `${location.pathname}${location.search}${location.hash}` };
    return <Navigate to="/login" replace state={state} />;
  }
  return children;
}

/** Shows the 403 page, at the same URL, to anyone whose role isn't listed. */
export function RequireRole({
  roles,
  children,
}: {
  roles: readonly AdminRole[];
  children: ReactNode;
}) {
  const { user } = useSession();
  return canAccess(user?.role, roles) ? children : <ForbiddenPage />;
}

/** The login page is only for signed-out visitors; anyone signed in goes on to the app. */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const location = useLocation();

  if (status === 'loading') return <FullPageMessage>Loading…</FullPageMessage>;
  if (status === 'signedIn') return <Navigate to={returnPathFrom(location.state)} replace />;
  return children;
}
