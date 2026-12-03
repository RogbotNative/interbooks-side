/**
 * What inventory links carry in React Router's location state: the titles list's search and
 * filters (so "Back to titles" returns to the same view) and whether a title was just added.
 */
export interface InventoryNavState {
  /** The list's query string, such as "?status=ARCHIVED", or ''. */
  listSearch: string;
  added: boolean;
}

/** Reads the state defensively: anything unexpected falls back to the plain list. */
export function readNavState(state: unknown): InventoryNavState {
  const record =
    typeof state === 'object' && state !== null ? (state as Record<string, unknown>) : {};
  const listSearch = record['listSearch'];
  return {
    listSearch: typeof listSearch === 'string' && listSearch.startsWith('?') ? listSearch : '',
    added: record['added'] === true,
  };
}
