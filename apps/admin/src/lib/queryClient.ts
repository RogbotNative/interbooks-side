import { ApiError } from '@bookz/api-client';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

/** HTTP 401: the API no longer accepts this session. */
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/** Retry network and server errors up to 3 times; never retry 4xx answers, which won't change. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 3;
}

/**
 * The admin app's QueryClient. A 401 from any query or mutation calls `onUnauthorized`, which signs
 * the user out. Other errors (403, 404, 500…) are for each screen to show.
 */
export function createAdminQueryClient({
  onUnauthorized,
}: {
  onUnauthorized: () => void;
}): QueryClient {
  const onError = (error: unknown) => {
    if (isUnauthorized(error)) onUnauthorized();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: { queries: { retry: shouldRetry } },
  });
}
