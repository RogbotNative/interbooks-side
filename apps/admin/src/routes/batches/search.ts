/** The API accepts 1–100 characters after trimming (ListBucketListsQuery, ListBatchesQuery). */
export const SEARCH_MAX = 100;

/** "  meera " → "meera"; blank → undefined, so the API gets no `q` at all. */
export function searchTerm(value: string | null): string | undefined {
  const trimmed = (value ?? '').trim().slice(0, SEARCH_MAX);
  return trimmed === '' ? undefined : trimmed;
}
