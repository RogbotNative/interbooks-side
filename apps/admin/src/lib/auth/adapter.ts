/**
 * How the admin app signs people in. The shell talks only to this interface, so BKZ-10 can swap the
 * dev stub for the real auth API without changing any screen.
 */

export interface Credentials {
  email: string;
  password: string;
}

/**
 * The signed-in account as the adapter reports it. `role` is whatever the server sent: the session
 * refuses anything that isn't an admin role.
 *
 * TODO(CONTRACT): replace with the session ("me") response type from @bookz/schemas (BKZ-09/10).
 */
export interface SignedInAccount {
  name: string;
  email: string;
  role: string;
}

export interface AuthAdapter {
  /** The account from an earlier sign-in that is still valid, or null. Called once at start-up. */
  restore(): Promise<SignedInAccount | null>;
  /** Rejects with an AuthError when the credentials are wrong or sign-in isn't possible. */
  signIn(credentials: Credentials): Promise<SignedInAccount>;
  signOut(): Promise<void>;
}

export type AuthErrorCode = 'INVALID_CREDENTIALS' | 'NOT_ADMIN' | 'UNAVAILABLE';

/** A sign-in failure the login page can show as it is. */
export class AuthError extends Error {
  override readonly name = 'AuthError';

  constructor(
    readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message);
  }
}
