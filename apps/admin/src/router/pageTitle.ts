import { useMatches } from 'react-router';

/** What each admin route keeps in its React Router `handle`. */
export interface RouteHandle {
  title: string;
}

function hasTitle(handle: unknown): handle is RouteHandle {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    typeof (handle as Record<string, unknown>)['title'] === 'string'
  );
}

/** The title of the deepest matched route that has one, or null. */
export function usePageTitle(): string | null {
  const matches = useMatches();
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle;
    if (hasTitle(handle)) return handle.title;
  }
  return null;
}
