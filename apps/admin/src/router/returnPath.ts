/** Router state the sign-in guard leaves for the login page: the page the user asked for. */
export interface LoginState {
  from: string;
}

/**
 * Where to go after signing in. Only a path inside this app is accepted, so nothing can send a
 * freshly signed-in user to another site; anything else goes to the start page.
 */
export function returnPathFrom(state: unknown): string {
  const from =
    typeof state === 'object' && state !== null ? (state as Record<string, unknown>)['from'] : null;

  if (typeof from !== 'string') return '/';
  if (!from.startsWith('/') || from.startsWith('//') || from.includes('\\')) return '/';
  if (from === '/login' || from.startsWith('/login?') || from.startsWith('/login/')) return '/';
  return from;
}
