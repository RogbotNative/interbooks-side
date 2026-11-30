import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useSession } from './auth/session';
import { createAdminQueryClient } from './queryClient';

/**
 * TanStack Query for the admin app, tied to the session: a 401 from the API signs the user out,
 * and signing out forgets every cached answer, so the next account never sees the last one's data.
 */
export function AdminQueryProvider({ children }: { children: ReactNode }) {
  const { status, expire } = useSession();

  // `expire` only changes if the auth adapter does, so in practice this runs once.
  const queryClient = useMemo(() => createAdminQueryClient({ onUnauthorized: expire }), [expire]);

  useEffect(() => {
    if (status === 'signedOut') queryClient.clear();
  }, [status, queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
