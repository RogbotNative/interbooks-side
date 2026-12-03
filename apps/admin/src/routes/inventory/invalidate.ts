import {
  getListCategoriesQueryKey,
  getListCopiesQueryKey,
  getListTagsQueryKey,
  getListTitlesQueryKey,
} from '@bookz/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/** Every catalogue list and record: titles, copies, categories and tags. */
const cataloguePaths = [
  getListTitlesQueryKey()[0],
  getListCopiesQueryKey()[0],
  getListCategoriesQueryKey()[0],
  getListTagsQueryKey()[0],
];

/**
 * After any inventory write, refetch the catalogue: a new copy changes a title's counts, a deleted
 * tag leaves its titles, and so on. Matches `/v1/admin/titles` and `/v1/admin/titles/<id>` alike.
 */
export function useRefreshCatalogue(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      queryClient.invalidateQueries({
        predicate: ({ queryKey }) => {
          const [path] = queryKey;
          return (
            typeof path === 'string' &&
            cataloguePaths.some((base) => path === base || path.startsWith(`${base}/`))
          );
        },
      }),
    [queryClient],
  );
}
