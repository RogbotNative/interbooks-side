import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthError, type AuthAdapter, type SignedInAccount } from './adapter';
import { isAdminRole } from './roles';
import { SessionContext, type AdminUser, type Session } from './session';

type SessionState = Pick<Session, 'status' | 'user' | 'endReason'>;

const signedOut: SessionState = { status: 'signedOut', user: null, endReason: null };

/**
 * Holds who is signed in. Only SUPER_ADMIN and STAFF accounts get a session; any other role is
 * signed straight back out (AGENTS.md hard rule 8). The API enforces roles too: this only decides
 * what the admin app shows.
 */
export function SessionProvider({
  adapter,
  children,
}: {
  adapter: AuthAdapter;
  children: ReactNode;
}) {
  const [state, setState] = useState<SessionState>({
    status: 'loading',
    user: null,
    endReason: null,
  });

  useEffect(() => {
    let active = true;
    adapter
      .restore()
      .then(async (account) => {
        const user = account ? toAdminUser(account) : null;
        if (account && !user) await quietSignOut(adapter);
        if (active) setState(user ? { status: 'signedIn', user, endReason: null } : signedOut);
      })
      .catch(() => {
        if (active) setState(signedOut);
      });
    return () => {
      active = false;
    };
  }, [adapter]);

  const signIn = useCallback(
    async (credentials: Parameters<Session['signIn']>[0]) => {
      const account = await adapter.signIn(credentials);
      const user = toAdminUser(account);
      if (!user) {
        await quietSignOut(adapter);
        throw new AuthError('NOT_ADMIN', "This account can't use the admin app.");
      }
      setState({ status: 'signedIn', user, endReason: null });
      return user;
    },
    [adapter],
  );

  const signOut = useCallback(async () => {
    // Forget the user here first, so a failed network call can't leave anyone signed in.
    setState({ status: 'signedOut', user: null, endReason: 'signedOut' });
    await adapter.signOut();
  }, [adapter]);

  const expire = useCallback(() => {
    setState((current) =>
      current.status === 'signedIn'
        ? { status: 'signedOut', user: null, endReason: 'expired' }
        : current,
    );
    void quietSignOut(adapter);
  }, [adapter]);

  const session = useMemo<Session>(
    () => ({ ...state, signIn, signOut, expire }),
    [state, signIn, signOut, expire],
  );

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

function toAdminUser(account: SignedInAccount): AdminUser | null {
  if (!isAdminRole(account.role)) return null;
  return { name: account.name, email: account.email, role: account.role };
}

async function quietSignOut(adapter: AuthAdapter): Promise<void> {
  try {
    await adapter.signOut();
  } catch {
    // Nothing more to do: the app already treats the user as signed out.
  }
}
