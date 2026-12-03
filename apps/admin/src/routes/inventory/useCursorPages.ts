import { useState } from 'react';

/**
 * Previous / Next over a cursor-paged list (`{ items, nextCursor }`). The API's cursors only go
 * forward, so the ones already used are kept to go back. Changing `resetKey` (the search and
 * filters) starts again at page 1.
 */
export function useCursorPages(resetKey: string) {
  const [state, setState] = useState<{ key: string; cursors: (string | undefined)[] }>({
    key: resetKey,
    cursors: [undefined],
  });
  const cursors = state.key === resetKey ? state.cursors : [undefined];

  return {
    /** Send this as `cursor`; undefined on page 1. */
    cursor: cursors[cursors.length - 1],
    page: cursors.length,
    hasPrevious: cursors.length > 1,
    next(nextCursor: string) {
      setState({ key: resetKey, cursors: [...cursors, nextCursor] });
    },
    previous() {
      setState({ key: resetKey, cursors: cursors.slice(0, -1) });
    },
  };
}
