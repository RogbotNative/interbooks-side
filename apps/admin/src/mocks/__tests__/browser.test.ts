import { handlers } from '@bookz/api-client/mocks';
import { describe, expect, it, vi } from 'vitest';
import { startWorker } from '../browser';
import { onUnhandledRequest } from '../unhandledRequest';

// jsdom has no service workers, so record what the real setupWorker would have been given. The
// worker is created when browser.ts is imported, before any test runs, so its arguments are kept
// in a plain array rather than in mock call history, which is cleared between tests.
const { workerHandlers, start } = vi.hoisted(() => ({
  workerHandlers: [] as unknown[][],
  start: vi.fn<(options: unknown) => Promise<void>>(),
}));
vi.mock('msw/browser', () => ({
  setupWorker: (...given: unknown[]) => {
    workerHandlers.push(given);
    return { start };
  },
}));

describe('mock mode worker (browser.ts)', () => {
  it('serves every handler the contract generates, so new ones need no admin change', () => {
    expect(handlers.length).toBeGreaterThan(0);
    expect(workerHandlers).toEqual([handlers]);
  });

  it('starts the committed worker file with the /v1-only unhandled-request rule', async () => {
    await startWorker();

    expect(start).toHaveBeenCalledWith({
      onUnhandledRequest,
      serviceWorker: { url: '/mockServiceWorker.js' },
    });
  });

  it('passes a failed start on to startMockMode', async () => {
    const failure = new Error('Service workers are not available');
    start.mockRejectedValueOnce(failure);

    await expect(startWorker()).rejects.toBe(failure);
  });
});
