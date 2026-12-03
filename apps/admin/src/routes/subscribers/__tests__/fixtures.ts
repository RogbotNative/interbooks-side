import type {
  BatchSummary,
  BucketList,
  Plan,
  Subscriber,
  SubscriberSummary,
} from '@bookz/api-client';
import { http, HttpResponse } from 'msw';
import { server } from '../../../test/server';

/** Fixed records for the subscribers and plans tests, shaped by the BKZ-09 contract. */

/**
 * The first test in a file also pays for loading the app's modules. Under the full parallel
 * `pnpm test` run that can outlast Testing Library's 1 s default, so that test's first wait
 * gets more time (FIRST_LOAD) and the test itself a longer limit (FIRST_TEST_TIMEOUT).
 */
export const FIRST_LOAD = { timeout: 4000 };
export const FIRST_TEST_TIMEOUT = 15_000;

export const id = (n: number) => `3f2a9c1e-8b7d-4e6f-a5c4-${String(n).padStart(12, '0')}`;

export function summary(overrides: Partial<SubscriberSummary> = {}): SubscriberSummary {
  return {
    id: id(1),
    name: 'Meera Iyer',
    phone: '+919876543210',
    email: 'meera@example.test',
    status: 'PENDING_APPROVAL',
    city: 'Bengaluru',
    planName: null,
    subscriptionStatus: null,
    openBatchStatus: null,
    joinedAt: '2026-12-01T05:30:00.000Z',
    ...overrides,
  };
}

export function subscriber(overrides: Partial<Subscriber> = {}): Subscriber {
  return {
    ...summary(),
    address: {
      line1: '12, 4th Cross, Indiranagar',
      line2: null,
      landmark: 'Near the metro station',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    },
    consents: [{ kind: 'TERMS', version: '2026-11', acceptedAt: '2026-12-01T05:31:00.000Z' }],
    assignedPlan: null,
    subscription: null,
    openBatch: null,
    bucketList: null,
    booksOut: 0,
    statusReason: null,
    approvedAt: null,
    deletionRequestedAt: null,
    ...overrides,
  };
}

export function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: id(101),
    name: 'Reader',
    description: 'Six books a month',
    booksPerBatch: 6,
    monthlyFeePaise: 149900,
    depositPaise: 0,
    active: true,
    activeSubscriberCount: 12,
    createdAt: '2026-11-01T05:30:00.000Z',
    updatedAt: '2026-11-01T05:30:00.000Z',
    ...overrides,
  };
}

export function bucketList(overrides: Partial<BucketList> = {}): BucketList {
  return {
    id: id(201),
    subscriber: { id: id(1), name: 'Meera Iyer' },
    city: 'Bengaluru',
    planName: 'Reader',
    booksPerBatch: 6,
    status: 'SUBMITTED',
    itemCount: 2,
    allocatableCount: 1,
    submittedAt: '2026-12-02T05:30:00.000Z',
    outgoingBatch: null,
    items: [
      {
        priority: 1,
        title: { id: id(301), name: 'The Art of the Atlas' },
        authors: ['R. Menon'],
        coverUrl: null,
        availableCopies: 2,
      },
      {
        priority: 2,
        title: { id: id(302), name: 'Gardens of the Deccan' },
        authors: ['S. Rao', 'K. Das'],
        coverUrl: null,
        availableCopies: 0,
      },
    ],
    returnNote: null,
    updatedAt: '2026-12-02T05:30:00.000Z',
    ...overrides,
  };
}

export function batch(overrides: Partial<BatchSummary> = {}): BatchSummary {
  return {
    id: id(401),
    reference: 'B-00042',
    subscriber: { id: id(1), name: 'Meera Iyer' },
    city: 'Bengaluru',
    status: 'DELIVERED',
    copyCount: 6,
    createdAt: '2026-11-20T05:30:00.000Z',
    deliveredAt: '2026-11-22T05:30:00.000Z',
    updatedAt: '2026-11-22T05:30:00.000Z',
    ...overrides,
  };
}

/** An error in the API's `{ code, message }` envelope. */
export function apiError(status: number, code: string, message = 'Refused') {
  return HttpResponse.json({ code, message }, { status });
}

/** Records the URL and body of every call to one endpoint, answering with `reply`. */
export function recordCalls(
  method: 'get' | 'post' | 'patch',
  path: string,
  reply: (body: unknown, url: URL) => Response | Promise<Response>,
) {
  const calls: { url: URL; body: unknown }[] = [];
  const handler = http[method](`*${path}`, async ({ request }) => {
    const text = method === 'get' ? '' : await request.text();
    const body: unknown = text === '' ? undefined : JSON.parse(text);
    const url = new URL(request.url);
    calls.push({ url, body });
    return reply(body, url);
  });
  return { calls, handler };
}

/**
 * Serves one subscriber with its bucket list, batches and (for the assign-plan form) the plan
 * list. Returns the calls to the batch list and to the plan list.
 */
export function serveSubscriber(
  record: Subscriber,
  {
    list = bucketList(),
    batches = [batch()],
    plans = [plan(), plan({ id: id(102), name: 'Collector', booksPerBatch: 10, active: false })],
  }: { list?: BucketList; batches?: BatchSummary[]; plans?: Plan[] } = {},
) {
  const batchCalls = recordCalls('get', '/v1/admin/batches', () =>
    HttpResponse.json({ items: batches, nextCursor: null }),
  );
  const planCalls = recordCalls('get', '/v1/admin/plans', () =>
    HttpResponse.json({ items: plans }),
  );
  server.use(
    recordCalls('get', `/v1/admin/subscribers/${record.id}`, () => HttpResponse.json(record))
      .handler,
    recordCalls('get', `/v1/admin/bucket-lists/${list.id}`, () => HttpResponse.json(list)).handler,
    batchCalls.handler,
    planCalls.handler,
  );
  return { batchCalls: batchCalls.calls, planCalls: planCalls.calls };
}
