import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startMockMode } from '../startMockMode';

// The real worker needs a browser with service workers; here we only check whether it is started.
const { startWorker } = vi.hoisted(() => ({ startWorker: vi.fn<() => Promise<void>>() }));
vi.mock('../browser', () => ({ startWorker }));

beforeEach(() => {
  startWorker.mockReset();
  startWorker.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('startMockMode', () => {
  it('starts the mock worker in the dev server with the flag, before saying it is on', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    let started = false;
    startWorker.mockImplementation(async () => {
      started = true;
    });

    await expect(startMockMode()).resolves.toBe(true);
    expect(startWorker).toHaveBeenCalledTimes(1);
    expect(started).toBe(true);
  });

  it('leaves the worker alone in the dev server without the flag', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_USE_MOCKS', undefined);

    await expect(startMockMode()).resolves.toBe(false);
    expect(startWorker).not.toHaveBeenCalled();
  });

  it('never starts the worker in a production build, even with the flag', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_USE_MOCKS', 'true');

    await expect(startMockMode()).resolves.toBe(false);
    expect(startWorker).not.toHaveBeenCalled();
  });

  it('fails loudly when the worker cannot start, instead of quietly using the real API', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    const failure = new Error('Service workers are not available');
    startWorker.mockRejectedValue(failure);

    await expect(startMockMode()).rejects.toBe(failure);
  });
});
