import { createContext, useContext } from 'react';
import type { Credentials } from './adapter';
import type { AdminRole } from './roles';

/** The signed-in admin user. Only ever holds an admin role. */
export interface AdminUser {
  name: string;
  email: string;
  role: AdminRole;
}

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

export interface Session {
  /** `loading` until the start-up check for an earlier sign-in finishes. */
  status: SessionStatus;
  user: AdminUser | null;
  /**
   * Why the last session ended: `signedOut` when the user chose to, `expired` when the API ended
   * it (HTTP 401), null when nobody has signed in since the app opened.
   */
  endReason: 'signedOut' | 'expired' | null;
  /** Rejects with an AuthError; refuses accounts without an admin role. */
  signIn(credentials: Credentials): Promise<AdminUser>;
  signOut(): Promise<void>;
  /** Ends the session because the API no longer accepts it. */
  expire(): void;
}

export const SessionContext = createContext<Session | null>(null);

/** The current admin session: who is signed in and with which role. */
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error('useSession() must be used inside <SessionProvider>.');
  }
  return session;
}
