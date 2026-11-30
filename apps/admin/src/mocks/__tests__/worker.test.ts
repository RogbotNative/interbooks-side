import mswPackage from 'msw/package.json' with { type: 'json' };
import { describe, expect, it } from 'vitest';
import workerSource from '../../../public/mockServiceWorker.js?raw';

describe('public/mockServiceWorker.js', () => {
  // pnpm blocks msw's install script (allowBuilds in pnpm-workspace.yaml), so nothing updates the
  // committed worker when msw is upgraded. MSW refuses an outdated worker, so catch it here.
  it('matches the installed msw version (after upgrading msw, run: pnpm --filter admin exec msw init)', () => {
    const workerVersion = /const PACKAGE_VERSION = '([^']+)'/.exec(workerSource)?.[1];

    expect(workerVersion).toBe(mswPackage.version);
  });
});
