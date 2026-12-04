/** The "Plan saved" message the form pages pass to /plans in the router's location state. */
export function savedNotice(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  const notice = (state as Record<string, unknown>)['notice'];
  return typeof notice === 'string' && notice !== '' ? notice : null;
}
