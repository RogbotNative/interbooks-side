import {
  getAllocationProposal,
  getBucketList,
  listBucketLists,
  type AllocationProposal,
  type BucketList,
  type ConfirmAllocation,
  type Copy,
} from '@bookz/api-client';
import { demoStore } from '@bookz/api-client/mocks';
import { http, HttpResponse } from 'msw';
import { server } from '../../../test/server';

/** Test helpers for the batches section: fixed fixtures and demo-data finders. */

export function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export const LIST_ID = uuid(1);
export const SUBSCRIBER = { id: uuid(2), name: 'Meera Iyer' };

export const titleRef = (n: number) => ({ id: uuid(100 + n), name: `Title ${n}` });

/** Copy `variant` of title `n`: code BKZ-0000n<variant>. */
export function copyOf(n: number, variant = 0) {
  return {
    id: uuid(1000 + n * 10 + variant),
    code: `BKZ-${String(n * 10 + variant).padStart(6, '0')}`,
    condition: 'GOOD' as const,
  };
}

/** Each entry is one title in priority order: proposed, skipped as BATCH_FULL, or no copy. */
export type Slot = 'PROPOSED' | 'FULL' | 'NONE';

export function fixtureProposal(
  slots: readonly Slot[],
  { n = 6, hasOutgoingBatch = false }: { n?: number; hasOutgoingBatch?: boolean } = {},
): AllocationProposal {
  const items = slots.map((slot, index) => ({
    priority: index + 1,
    title: titleRef(index + 1),
    copy: slot === 'PROPOSED' ? copyOf(index + 1) : null,
    skippedReason:
      slot === 'PROPOSED'
        ? null
        : slot === 'FULL'
          ? ('BATCH_FULL' as const)
          : ('NO_AVAILABLE_COPY' as const),
  }));
  const proposedCopyIds = items.flatMap((item) => (item.copy ? [item.copy.id] : []));
  return {
    bucketListId: LIST_ID,
    subscriber: SUBSCRIBER,
    booksPerBatch: n,
    items,
    proposedCopyIds,
    shortBy: Math.max(n - proposedCopyIds.length, 0),
    hasOutgoingBatch,
  };
}

export function fixtureBucketList(
  proposal: AllocationProposal,
  outgoingBatch: BucketList['outgoingBatch'] = null,
): BucketList {
  return {
    id: LIST_ID,
    subscriber: SUBSCRIBER,
    city: 'Bengaluru',
    planName: 'Classic',
    booksPerBatch: proposal.booksPerBatch,
    status: 'SUBMITTED',
    itemCount: proposal.items.length,
    allocatableCount: proposal.items.filter((item) => item.skippedReason !== 'NO_AVAILABLE_COPY')
      .length,
    submittedAt: '2026-12-01T05:30:00.000Z',
    outgoingBatch,
    items: proposal.items.map((item) => ({
      priority: item.priority,
      title: item.title,
      authors: [`Author ${item.priority}`],
      coverUrl: null,
      availableCopies: item.skippedReason === 'NO_AVAILABLE_COPY' ? 0 : 2,
    })),
    returnNote: null,
    updatedAt: '2026-12-01T05:30:00.000Z',
  };
}

export function fixtureCopy(n: number, variant: number, overrides: Partial<Copy> = {}): Copy {
  const { id, code } = copyOf(n, variant);
  return {
    id,
    code,
    title: titleRef(n),
    status: 'AVAILABLE',
    condition: 'GOOD',
    acquiredOn: '2026-01-10',
    notes: null,
    currentBatch: null,
    updatedAt: '2026-12-01T05:30:00.000Z',
    ...overrides,
  };
}

/** Serves the allocation page from fixtures instead of the demo data. */
export function serveFixture(
  proposal: AllocationProposal,
  {
    list = fixtureBucketList(proposal),
    copies = (titleId: string) => {
      const n = Number(titleId.slice(-12)) - 100;
      return [
        fixtureCopy(n, 1, { condition: 'FAIR' }),
        fixtureCopy(n, 2, { condition: 'LIKE_NEW' }),
      ];
    },
  }: { list?: BucketList; copies?: (titleId: string) => Copy[] } = {},
) {
  server.use(
    http.get('*/v1/admin/bucket-lists/:id/allocation-proposal', () => HttpResponse.json(proposal)),
    http.get('*/v1/admin/bucket-lists/:id', () => HttpResponse.json(list)),
    http.get('*/v1/admin/copies', ({ request }) => {
      const titleId = new URL(request.url).searchParams.get('titleId') ?? '';
      return HttpResponse.json({ items: copies(titleId), nextCursor: null });
    }),
  );
}

/** Records every confirm request body, then lets the next handler answer it. */
export function recordConfirms(): ConfirmAllocation[] {
  const bodies: ConfirmAllocation[] = [];
  server.use(
    http.post('*/v1/admin/batches', async ({ request }) => {
      bodies.push((await request.clone().json()) as ConfirmAllocation);
      // No response: MSW moves on to the next matching handler.
    }),
  );
  return bodies;
}

export function apiErrorResponse(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>,
) {
  return HttpResponse.json(details ? { code, message, details } : { code, message }, { status });
}

/**
 * A bucket list in the demo data that the demo API will allocate: awaiting allocation, the
 * subscriber approved with an active subscription (BR-06), and `test` true for its proposal.
 */
export async function demoAllocatableList(
  test: (proposal: AllocationProposal, list: BucketList) => boolean = () => true,
) {
  const db = demoStore();
  const page = await listBucketLists({ queue: 'AWAITING_ALLOCATION', limit: 100 });
  for (const summary of page.items) {
    const subscriber = db.subscribers.find((s) => s.id === summary.subscriber.id);
    if (subscriber?.status !== 'APPROVED' || subscriber.subscription?.status !== 'ACTIVE') continue;
    const proposal = await getAllocationProposal(summary.id);
    if (proposal.hasOutgoingBatch || proposal.proposedCopyIds.length === 0) continue;
    const list = await getBucketList(summary.id);
    if (test(proposal, list)) return { proposal, list };
  }
  throw new Error('The demo data has no bucket list this test can allocate.');
}
