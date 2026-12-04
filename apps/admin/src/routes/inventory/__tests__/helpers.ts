import { configure, within } from '@testing-library/react';
import { http } from 'msw';
import { vi } from 'vitest';
import type { SignedInAccount } from '../../../lib/auth/adapter';
import { adminRoutes } from '../../../router/registry';
import { superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';

/*
 * These tests drive the whole app (router, session, React Query, MSW, 25-row tables). On a busy
 * machine a first render can take seconds, past the 1 s query and 5 s test defaults, so the files
 * that import this module get more room. Each test file runs isolated, so no other file is affected.
 */
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 30_000 });

/** The real admin app at an inventory URL, signed in as `account`. */
export function renderInventory(path = '/inventory', account: SignedInAccount = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

/** The data rows of a table (its second row group). */
export function bodyRows(table: HTMLElement): HTMLElement[] {
  const [, body] = within(table).getAllByRole('rowgroup');
  return within(body!).getAllByRole('row');
}

export interface SeenRequest {
  url: URL;
  body: unknown;
}

/**
 * Records every request to `path` (e.g. `/v1/admin/titles`), then lets the demo mocks answer it as
 * usual. Use it to check what a screen sent.
 */
export function watchRequests(method: 'get' | 'post' | 'patch' | 'delete', path: string) {
  const seen: SeenRequest[] = [];
  server.use(
    http[method](`*${path}`, async ({ request }) => {
      const text = await request.clone().text();
      seen.push({ url: new URL(request.url), body: text === '' ? undefined : JSON.parse(text) });
      // Returning nothing hands the request on to the next handler: the demo mocks.
    }),
  );
  return seen;
}
