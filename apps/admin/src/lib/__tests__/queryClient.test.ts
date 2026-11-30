import { ApiError } from '@bookz/api-client';
import { MutationObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { createAdminQueryClient, shouldRetry } from '../queryClient';

function failingQuery(error: unknown) {
  const onUnauthorized = vi.fn();
  const client = createAdminQueryClient({ onUnauthorized });
  const run = client
    .fetchQuery({ queryKey: ['test'], queryFn: () => Promise.reject(error), retry: false })
    .catch(() => undefined);
  return { onUnauthorized, run };
}

describe('createAdminQueryClient', () => {
  it('signs the user out when a query gets 401', async () => {
    const { onUnauthorized, run } = failingQuery(new ApiError(401, 'UNAUTHORIZED', 'Expired'));
    await run;

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('signs the user out when a mutation gets 401', async () => {
    const onUnauthorized = vi.fn();
    const client = createAdminQueryClient({ onUnauthorized });
    const observer = new MutationObserver(client, {
      mutationFn: () => Promise.reject(new ApiError(401, 'UNAUTHORIZED', 'Expired')),
    });

    await observer.mutate().catch(() => undefined);

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['403 forbidden', new ApiError(403, 'FORBIDDEN', 'No')],
    ['500 server error', new ApiError(500, 'INTERNAL', 'Boom')],
    ['network failure', new ApiError(0, 'NETWORK', 'Offline')],
    ['a plain error', new Error('bug')],
  ])('keeps the user signed in on %s', async (_case, error) => {
    const { onUnauthorized, run } = failingQuery(error);
    await run;

    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('shouldRetry', () => {
  it('never retries 4xx answers', () => {
    expect(shouldRetry(0, new ApiError(401, 'UNAUTHORIZED', ''))).toBe(false);
    expect(shouldRetry(0, new ApiError(403, 'FORBIDDEN', ''))).toBe(false);
    expect(shouldRetry(0, new ApiError(404, 'NOT_FOUND', ''))).toBe(false);
  });

  it('retries server and network errors up to 3 times', () => {
    expect(shouldRetry(0, new ApiError(500, 'INTERNAL', ''))).toBe(true);
    expect(shouldRetry(2, new ApiError(0, 'NETWORK', ''))).toBe(true);
    expect(shouldRetry(3, new ApiError(503, 'UNAVAILABLE', ''))).toBe(false);
  });
});
