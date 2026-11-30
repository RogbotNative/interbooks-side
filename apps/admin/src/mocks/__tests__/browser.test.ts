import { handlers } from '@bookz/api-client/mocks';
import type * as Mocks from '@bookz/api-client/mocks';
import { describe, expect, it, vi } from 'vitest';
import { fakeAuthAdapter, staff } from '../../test/fakeAuthAdapter';
import { followSignIns, startWorker } from '../browser';
import { onUnhandledRequest } from '../unhandledRequest';

// jsdom has no service workers, so record what the real setupWorker would have been given. The
// worker is created when browser.ts is imported, before any test runs, so its arguments are kept
// in a plain array rather than in mock call history, which is cleared between tests.
const { workerHandlers, start, setDemoRole } = vi.hoisted(() => ({
  workerHandlers: [] as unknown[][],
  start: vi.fn<(options: unknown) => Promise<void>>(),
  setDemoRole: vi.fn(),
}));
// The real mocks, except the role setter, so the test can see what followSignIns tells them.
vi.mock('@bookz/api-client/mocks', async (importOriginal) => ({
  ...(await importOriginal<typeof Mocks>()),
  setDemoRole,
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

  it('tells the demo mocks the role of whoever signs in, and nobody after sign-out', async () => {
    const adapter = followSignIns(fakeAuthAdapter());

    await adapter.signIn({ email: staff.email, password: 'any' });
    expect(setDemoRole).toHaveBeenLastCalledWith('STAFF');
    await adapter.signOut();
    expect(setDemoRole).toHaveBeenLastCalledWith(null);
  });

  it('passes a failed start on to startMockMode', async () => {
    const failure = new Error('Service workers are not available');
    start.mockRejectedValueOnce(failure);

    await expect(startWorker()).rejects.toBe(failure);
  });
});
