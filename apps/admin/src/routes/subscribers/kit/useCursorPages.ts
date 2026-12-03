import { useState } from 'react';

/**
 * Cursor paging for the API's `{ items, nextCursor }` pages: a stack of the cursors that led to
 * the current page. It starts again at page 1 whenever `resetKey` changes (a new filter).
 */
export function useCursorPages(resetKey: string) {
  const [state, setState] = useState<{ key: string; cursors: string[] }>({
    key: resetKey,
    cursors: [],
  });
  const cursors = state.key === resetKey ? state.cursors : [];

  return {
    /** Pass to the list query; undefined on page 1. */
    cursor: cursors.at(-1),
    page: cursors.length + 1,
    next: (nextCursor: string) => setState({ key: resetKey, cursors: [...cursors, nextCursor] }),
    previous: () => setState({ key: resetKey, cursors: cursors.slice(0, -1) }),
  };
}
