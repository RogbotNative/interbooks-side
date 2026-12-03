import {
  CopyCodeSchema,
  OPEN_BATCH_STATUSES,
  OUTGOING_BATCH_STATUSES,
  RETURNING_BATCH_STATUSES,
  PaiseSchema,
  type BatchStatus,
  type CopyStatus,
} from '@bookz/schemas';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DEMO_ROLE_HEADER, demoHandlers, resetDemoStore, setDemoRole } from '../../mocks';
import type { DemoStore } from '../../mocks/demo/store';
import {
  ApiError,
  approveSubscriber,
  archiveTitle,
  cancelBatch,
  cancelDeliveryTask,
  changeCopyStatus,
  configureApiClient,
  confirmAllocation,
  createDeliveryTask,
  exportInventory,
  exportPayments,
  getAllocationProposal,
  getDashboard,
  getSubscriber,
  listAuditLog,
  listBucketLists,
  listPayments,
  listSubscribers,
  listTitles,
  recordInspection,
  rejectSubscriber,
  rescheduleDeliveryTask,
  updateStaff,
} from '../index';
import { contractOperations, schemaFor } from './contract';

const BASE = 'http://demo.interbooks.test';
const server = setupServer(...demoHandlers);
const asStaff = { headers: { [DEMO_ROLE_HEADER]: 'STAFF' } };
let db: DemoStore;

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  configureApiClient({ baseUrl: BASE });
});
beforeEach(() => {
  db = resetDemoStore(new Date('2026-11-30T05:30:00.000Z'));
  setDemoRole(null);
});
afterAll(() => server.close());

/** The ApiError a call rejects with. */
async function failure(call: Promise<unknown>): Promise<ApiError> {
  const error: unknown = await call.then(
    () => {
      throw new Error('expected the call to fail');
    },
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

const BATCH_COPY_STATUS: Partial<Record<BatchStatus, CopyStatus[]>> = {
  CONFIRMED: ['RESERVED'],
  DISPATCHED: ['RESERVED'],
  DELIVERED: ['OUT_WITH_SUBSCRIBER'],
  PICKUP_SCHEDULED: ['OUT_WITH_SUBSCRIBER'],
  // Inspected copies leave the batch (AVAILABLE, DAMAGED or RETIRED); the rest wait.
  RETURNED: ['IN_INSPECTION', 'AVAILABLE', 'DAMAGED', 'RETIRED'],
};

describe('demo data', () => {
  it('has the seeded catalogue: 50 titles and 200 copies with unique BKZ codes', () => {
    expect(db.titles).toHaveLength(50);
    expect(db.copies).toHaveLength(200);
    expect(new Set(db.copies.map((c) => c.code)).size).toBe(200);
    for (const c of db.copies) expect(CopyCodeSchema.safeParse(c.code).success).toBe(true);
  });

  it('is the same on every reset (seeded), so screens and screenshots are stable', () => {
    const again = resetDemoStore(new Date('2026-11-30T05:30:00.000Z'));
    expect(again.subscribers.map((s) => s.name)).toEqual(db.subscribers.map((s) => s.name));
    expect(again.copies.map((c) => c.status)).toEqual(db.copies.map((c) => c.status));
  });

  it('gives a subscriber at most one batch going out and one coming back (BR-03 swap rule)', () => {
    for (const s of db.subscribers) {
      for (const group of [OUTGOING_BATCH_STATUSES, RETURNING_BATCH_STATUSES]) {
        const held = db.batches.filter((b) => b.subscriberId === s.id && group.includes(b.status));
        expect(held.length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('keeps every copy in a state its batch allows (PRODUCT.md §4.1, §4.2)', () => {
    for (const b of db.batches) {
      const allowed = BATCH_COPY_STATUS[b.status];
      if (!allowed) continue;
      for (const copyId of b.copyIds) {
        expect(allowed).toContain(db.copies.find((c) => c.id === copyId)!.status);
      }
    }
    for (const c of db.copies) {
      const held = ['RESERVED', 'OUT_WITH_SUBSCRIBER', 'IN_INSPECTION'].includes(c.status);
      expect(c.batchId !== null).toBe(held);
    }
  });

  it('keeps a plan’s batches within its books per batch (BR-01)', () => {
    for (const b of db.batches) {
      const s = db.subscribers.find((x) => x.id === b.subscriberId)!;
      const plan = db.plans.find((p) => p.id === s.subscription!.planId)!;
      expect(b.copyIds.length).toBeLessThanOrEqual(plan.booksPerBatch);
    }
  });

  it.each([0, 1, 2, 3, 4, 5, 6])(
    'stays consistent whatever day the demo runs (today + %d days)',
    (days) => {
      const d = resetDemoStore(
        new Date(Date.parse('2026-11-30T05:30:00.000Z') + days * 86_400_000),
      );
      const ist = (iso: string) =>
        new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 10);
      for (const t of d.tasks) {
        const slotDate = d.slots.find((s) => s.id === t.slotId)!.date;
        if (t.startedAt) expect(ist(t.startedAt)).toBe(slotDate);
        if (t.completedAt) expect(ist(t.completedAt)).toBe(slotDate);
      }
      expect(d.tasks.some((t) => d.slots.find((s) => s.id === t.slotId)!.date === d.today)).toBe(
        true,
      );
    },
  );

  it('stores money as integer paise only', () => {
    const amounts = [
      ...db.plans.flatMap((p) => [p.monthlyFeePaise, p.depositPaise]),
      ...db.payments.flatMap((p) => [
        p.amountPaise,
        p.refundedPaise,
        ...p.refunds.map((r) => r.amountPaise),
      ]),
    ];
    for (const amount of amounts) expect(PaiseSchema.safeParse(amount).success).toBe(true);
  });
});

describe('demo responses match the contract', () => {
  const ids = (d: DemoStore): Record<string, string> => ({
    titleId: d.titles[0]!.id,
    copyId: d.copies[0]!.id,
    subscriberId: d.subscribers.find((s) => s.status === 'APPROVED')!.id,
    planId: d.plans[0]!.id,
    bucketListId: d.bucketLists.find((l) => l.status === 'SUBMITTED')!.id,
    batchId: d.batches.find((b) => b.status === 'RETURNED')!.id,
    requestId: d.replenishments[0]!.id,
    importId: d.imports[0]!.id,
    taskId: d.tasks[0]!.id,
    paymentId: d.payments[0]!.id,
  });

  it.each(
    contractOperations().filter(
      (op) => op.method === 'get' && op.responseSchemaId && /^\/v1\/(admin|auth)\//.test(op.path),
    ),
  )('GET $path matches $responseSchemaId', async (op) => {
    const values = ids(db);
    const url = op.samplePath.replace(/3f2a9c1e-8b7d-4e6f-a5c4-1b2d3e4f5a6b/g, () => '{}');
    let filled = op.path;
    for (const [name, value] of Object.entries(values)) filled = filled.replace(`{${name}}`, value);
    const query = url.includes('?') ? url.slice(url.indexOf('?')) : '';
    const res = await fetch(`${BASE}${filled}${query}`);
    expect(res.status).toBe(200);
    const result = schemaFor(op.responseSchemaId!).safeParse(await res.json());
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('pages lists with a cursor until nextCursor is null', async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await listTitles({ limit: 15, ...(cursor ? { cursor } : {}) });
      expect(page.items.length).toBeLessThanOrEqual(15);
      seen.push(...page.items.map((t) => t.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    expect(new Set(seen).size).toBe(50);
  });

  it('answers bad input with VALIDATION_FAILED in the error envelope', async () => {
    const res = await fetch(`${BASE}/v1/admin/titles?limit=500`);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      code: 'VALIDATION_FAILED',
      message: expect.any(String),
    });
  });
});

describe('subscriber actions', () => {
  it('approves a pending subscriber, and the list shows it', async () => {
    const pending = db.subscribers.find((s) => s.status === 'PENDING_APPROVAL')!;
    const result = await approveSubscriber(pending.id, {});
    expect(result.status).toBe('APPROVED');
    const page = await listSubscribers({ status: 'APPROVED', limit: 100 });
    expect(page.items.map((s) => s.id)).toContain(pending.id);
    expect((await getSubscriber(pending.id)).approvedAt).not.toBeNull();
  });

  it('refuses to approve twice (ILLEGAL_TRANSITION)', async () => {
    const approved = db.subscribers.find((s) => s.status === 'APPROVED')!;
    const error = await failure(approveSubscriber(approved.id, {}));
    expect(error).toMatchObject({ status: 409, code: 'ILLEGAL_TRANSITION' });
  });

  it('needs a reason to reject', async () => {
    const pending = db.subscribers.find((s) => s.status === 'PENDING_APPROVAL')!;
    const error = await failure(rejectSubscriber(pending.id, { reason: '' }));
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });

  it('refuses Staff: approvals are Super Admin only', async () => {
    const pending = db.subscribers.find((s) => s.status === 'PENDING_APPROVAL')!;
    const error = await failure(approveSubscriber(pending.id, {}, asStaff));
    expect(error).toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(db.subscribers.find((s) => s.id === pending.id)!.status).toBe('PENDING_APPROVAL');
  });
});

describe('the demo answers as whoever is signed in (admin mock mode)', () => {
  it('scopes to Staff once Staff signs in, with no header on the request', async () => {
    setDemoRole('STAFF');
    expect((await getDashboard()).revenueThisMonthPaise).toBeNull();
    expect(await failure(listPayments({}))).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('answers as Super Admin again after Super Admin signs in', async () => {
    setDemoRole('STAFF');
    setDemoRole('SUPER_ADMIN');
    expect(Number.isInteger((await getDashboard()).revenueThisMonthPaise)).toBe(true);
  });

  it('falls back to Super Admin when nobody is signed in', async () => {
    setDemoRole(null);
    expect((await listPayments({})).items.length).toBeGreaterThan(0);
  });

  it('lets the request header override the signed-in role, either way', async () => {
    setDemoRole('STAFF');
    const asSuperAdmin = { headers: { [DEMO_ROLE_HEADER]: 'SUPER_ADMIN' } };
    expect(Number.isInteger((await getDashboard(asSuperAdmin)).revenueThisMonthPaise)).toBe(true);
    setDemoRole('SUPER_ADMIN');
    expect((await getDashboard(asStaff)).revenueThisMonthPaise).toBeNull();
  });

  it('ignores an unknown role in the header and keeps the signed-in role', async () => {
    setDemoRole('STAFF');
    const forged = { headers: { [DEMO_ROLE_HEADER]: 'ROOT' } };
    expect((await getDashboard(forged)).revenueThisMonthPaise).toBeNull();
  });
});

describe('money stays with Super Admin (PRODUCT.md §2)', () => {
  it('gives Super Admin revenue in paise and Staff null', async () => {
    const sa = await getDashboard();
    expect(Number.isInteger(sa.revenueThisMonthPaise)).toBe(true);
    const staff = await getDashboard(asStaff);
    expect(staff.revenueThisMonthPaise).toBeNull();
    expect(staff.failedPaymentsThisMonth).toBeNull();
    expect(staff.activeSubscribers).toBe(sa.activeSubscribers);
  });

  it('refuses Staff the payments list and the payments export', async () => {
    expect(await failure(listPayments({}, asStaff))).toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(await failure(exportPayments({}, asStaff))).toMatchObject({ status: 403 });
  });

  it('leaves payment snapshots out of the audit log for Staff', async () => {
    const page = await listAuditLog({ entityType: 'PAYMENT', limit: 100 }, asStaff);
    expect(page.items.length).toBeGreaterThan(0);
    for (const entry of page.items) {
      expect(entry.before).toBeNull();
      expect(entry.after).toBeNull();
    }
  });
});

describe('allocation (hard rule 5, BR-01..03)', () => {
  const booksPerBatchOf = (subscriberId: string) => {
    const s = db.subscribers.find((x) => x.id === subscriberId)!;
    return db.plans.find((p) => p.id === s.subscription!.planId)!.booksPerBatch;
  };

  /** A submitted list whose subscriber is active and has no open batch. */
  function queuedList(accept: (subscriberId: string) => boolean = () => true) {
    const list = db.bucketLists.find((l) => {
      const s = db.subscribers.find((x) => x.id === l.subscriberId)!;
      const open = db.batches.some(
        (b) => b.subscriberId === s.id && OPEN_BATCH_STATUSES.includes(b.status),
      );
      return (
        l.status === 'SUBMITTED' && !open && s.subscription?.status === 'ACTIVE' && accept(s.id)
      );
    });
    if (!list) throw new Error('The demo data has no bucket list for this test');
    return list;
  }

  it('lists exactly the lists the dashboard counts as awaiting allocation', async () => {
    const page = await listBucketLists({ queue: 'AWAITING_ALLOCATION', limit: 100 });
    const { bucketListsAwaitingAllocation } = await getDashboard();
    expect(page.items).toHaveLength(bucketListsAwaitingAllocation);
    for (const item of page.items) expect(item.outgoingBatch).toBeNull();

    const allocated = await listBucketLists({ queue: 'ALLOCATED', limit: 100 });
    expect(allocated.items.length).toBeGreaterThan(0);
    for (const item of allocated.items) expect(item.outgoingBatch).not.toBeNull();
  });

  it('confirms the next batch while the old one is coming back, so one visit can swap them', async () => {
    // A subscriber whose batch waits for pickup, with no pickup task yet, and a submitted list.
    const returning = db.batches.find(
      (b) =>
        b.status === 'PICKUP_SCHEDULED' &&
        !db.tasks.some((t) => t.pickupBatchId === b.id && t.status === 'ASSIGNED') &&
        db.bucketLists.some((l) => l.subscriberId === b.subscriberId && l.status === 'SUBMITTED'),
    );
    if (!returning) throw new Error('The demo data has no subscriber waiting for a swap');
    const list = db.bucketLists.find((l) => l.subscriberId === returning.subscriberId)!;

    const proposal = await getAllocationProposal(list.id);
    expect(proposal.hasOutgoingBatch).toBe(false);
    const next = await confirmAllocation({
      bucketListId: list.id,
      copyIds: proposal.proposedCopyIds,
      allowShort: true,
    });
    expect(next.status).toBe('CONFIRMED');

    const slot = db.slots.find((s) => s.date > db.today)!;
    const swap = await createDeliveryTask({
      type: 'SWAP',
      agentId: db.agents[0]!.id,
      slotId: slot.id,
      deliveryBatchId: next.id,
      pickupBatchId: returning.id,
    });
    expect(swap).toMatchObject({ type: 'SWAP', status: 'ASSIGNED' });

    // Now one is going out: a third batch is refused until this one comes back.
    const again = await failure(
      confirmAllocation({
        bucketListId: list.id,
        copyIds: proposal.proposedCopyIds,
        allowShort: true,
      }),
    );
    expect(again).toMatchObject({ status: 409 });
  });

  it('refuses a new batch while one is still at home (DELIVERED)', async () => {
    const home = db.batches.find(
      (b) =>
        b.status === 'DELIVERED' &&
        db.subscribers.find((s) => s.id === b.subscriberId)?.subscription?.status === 'ACTIVE',
    )!;
    const list = db.bucketLists.find((l) => l.subscriberId === home.subscriberId)!;
    const copy = db.copies.find((c) => c.status === 'AVAILABLE')!;
    list.status = 'SUBMITTED';
    list.titleIds = [copy.titleId];
    const error = await failure(
      confirmAllocation({ bucketListId: list.id, copyIds: [copy.id], allowShort: true }),
    );
    expect(error).toMatchObject({ status: 409, code: 'OPEN_BATCH_EXISTS' });
  });

  it('confirms a proposal: a CONFIRMED batch with RESERVED copies', async () => {
    const list = queuedList();
    const proposal = await getAllocationProposal(list.id);
    expect(proposal.proposedCopyIds.length).toBeGreaterThan(0);
    const batch = await confirmAllocation({
      bucketListId: list.id,
      copyIds: proposal.proposedCopyIds,
      allowShort: true,
    });
    expect(batch.status).toBe('CONFIRMED');
    for (const item of batch.items) expect(item.copyStatus).toBe('RESERVED');
  });

  it('refuses a second open batch (OPEN_BATCH_EXISTS)', async () => {
    const list = queuedList();
    const proposal = await getAllocationProposal(list.id);
    await confirmAllocation({
      bucketListId: list.id,
      copyIds: proposal.proposedCopyIds,
      allowShort: true,
    });
    const again = await failure(
      confirmAllocation({
        bucketListId: list.id,
        copyIds: proposal.proposedCopyIds,
        allowShort: true,
      }),
    );
    expect(again).toMatchObject({ status: 409, code: 'OPEN_BATCH_EXISTS' });
  });

  it('refuses copies that are no longer AVAILABLE (COPY_NOT_AVAILABLE)', async () => {
    const list = queuedList();
    const reserved = db.copies.find((c) => c.status === 'RESERVED')!;
    const error = await failure(
      confirmAllocation({ bucketListId: list.id, copyIds: [reserved.id], allowShort: true }),
    );
    expect(error).toMatchObject({ status: 409, code: 'COPY_NOT_AVAILABLE' });
  });

  it('refuses more copies than the plan’s books per batch (BATCH_TOO_LARGE)', async () => {
    // A plan below 10: 11 copies would already be refused by the schema (max 10).
    const list = queuedList((subscriberId) => booksPerBatchOf(subscriberId) < 10);
    const n = booksPerBatchOf(list.subscriberId);
    const copies = db.copies
      .filter((c) => c.status === 'AVAILABLE')
      .slice(0, n + 1)
      .map((c) => c.id);
    const error = await failure(
      confirmAllocation({ bucketListId: list.id, copyIds: copies, allowShort: false }),
    );
    expect(error).toMatchObject({ status: 409, code: 'BATCH_TOO_LARGE' });
  });

  it('refuses a short batch unless allowShort is set', async () => {
    const list = queuedList();
    const proposal = await getAllocationProposal(list.id);
    const error = await failure(
      confirmAllocation({
        bucketListId: list.id,
        copyIds: proposal.proposedCopyIds.slice(0, 1),
        allowShort: false,
      }),
    );
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });

  it('cancels only a CONFIRMED batch, and frees its copies', async () => {
    const delivered = db.batches.find((b) => b.status === 'DELIVERED')!;
    expect(await failure(cancelBatch(delivered.id, { reason: 'Changed mind' }))).toMatchObject({
      status: 409,
      code: 'ILLEGAL_TRANSITION',
    });

    const confirmed = db.batches.find(
      (b) =>
        b.status === 'CONFIRMED' &&
        !db.tasks.some((t) => t.deliveryBatchId === b.id && t.startedAt !== null),
    )!;
    const result = await cancelBatch(confirmed.id, { reason: 'Subscriber asked to wait' });
    expect(result.status).toBe('CANCELLED');
    for (const item of result.items) expect(item.copyStatus).toBe('AVAILABLE');
  });
});

describe('copies and titles', () => {
  it('refuses a manual move that isn’t repair, retire or write-off', async () => {
    const reserved = db.copies.find((c) => c.status === 'RESERVED')!;
    const error = await failure(
      changeCopyStatus(reserved.id, { to: 'RETIRED', note: 'Lost in the van' }),
    );
    expect(error).toMatchObject({ status: 409, code: 'ILLEGAL_TRANSITION' });
  });

  it('repairs a DAMAGED copy back to AVAILABLE, with the note in its history', async () => {
    const damaged = db.copies.find((c) => c.status === 'DAMAGED')!;
    const result = await changeCopyStatus(damaged.id, { to: 'AVAILABLE', note: 'Spine re-glued' });
    expect(result.status).toBe('AVAILABLE');
    expect(damaged.history.at(-1)).toMatchObject({
      from: 'DAMAGED',
      to: 'AVAILABLE',
      note: 'Spine re-glued',
    });
  });

  it('won’t archive a title with copies out (TITLE_HAS_COPIES_OUT)', async () => {
    const out = db.copies.find((c) => c.status === 'OUT_WITH_SUBSCRIBER')!;
    const error = await failure(archiveTitle(out.titleId));
    expect(error).toMatchObject({ status: 409, code: 'TITLE_HAS_COPIES_OUT' });
  });

  it('exports the inventory as CSV with the agreed header row', async () => {
    const csv = await exportInventory({ status: 'AVAILABLE' });
    const [header, ...rows] = csv.trim().split('\n');
    expect(header).toBe('code,title,status,condition,acquired_on,current_batch');
    expect(rows.length).toBe(db.copies.filter((c) => c.status === 'AVAILABLE').length);
  });
});

describe('return inspection', () => {
  it('needs a note for a damaged copy', async () => {
    const batch = db.batches.find((b) => b.status === 'RETURNED')!;
    const copyId = batch.copyIds.find((id) => !batch.inspections[id])!;
    const error = await failure(recordInspection(batch.id, copyId, { outcome: 'DAMAGED' }));
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });

  it('maps outcomes to copy statuses and closes the batch when every copy is done', async () => {
    const batch = db.batches.find(
      (b) => b.status === 'RETURNED' && Object.keys(b.inspections).length === 0,
    )!;
    const [first, second, ...rest] = batch.copyIds;
    await recordInspection(batch.id, first!, { outcome: 'DAMAGED', note: 'Torn jacket' });
    await recordInspection(batch.id, second!, { outcome: 'MISSING', note: 'Not in the bag' });
    let last;
    for (const copyId of rest) last = await recordInspection(batch.id, copyId, { outcome: 'GOOD' });
    expect(last?.pendingCount).toBe(0);
    expect(db.batches.find((b) => b.id === batch.id)!.status).toBe('CLOSED');
    expect(db.copies.find((c) => c.id === first)!.status).toBe('DAMAGED');
    expect(db.copies.find((c) => c.id === second)!.status).toBe('RETIRED');
    expect(db.copies.find((c) => c.id === rest[0])!.status).toBe('AVAILABLE');
  });

  it('refuses to inspect the same copy twice', async () => {
    const batch = db.batches.find((b) => b.status === 'RETURNED')!;
    const copyId = batch.copyIds[batch.copyIds.length - 1]!;
    await recordInspection(batch.id, copyId, { outcome: 'GOOD' });
    expect(await failure(recordInspection(batch.id, copyId, { outcome: 'GOOD' }))).toMatchObject({
      status: 409,
    });
  });
});

describe('deliveries and staff', () => {
  it('won’t cancel a task the agent has started (TASK_ALREADY_STARTED)', async () => {
    const started = db.tasks.find((t) => t.status === 'ASSIGNED' && t.startedAt !== null)!;
    const error = await failure(cancelDeliveryTask(started.id, { reason: 'Agent is ill' }));
    expect(error).toMatchObject({ status: 409, code: 'TASK_ALREADY_STARTED' });
  });

  it('reschedules a failed delivery into a free slot', async () => {
    const failed = db.tasks.find((t) => t.status === 'FAILED')!;
    const slot = db.slots.find((s) => s.date > db.today)!;
    const result = await rescheduleDeliveryTask(failed.id, { slotId: slot.id });
    expect(result).toMatchObject({ status: 'ASSIGNED', failure: null, slot: { date: slot.date } });
  });

  it('keeps at least one active Super Admin (LAST_SUPER_ADMIN)', async () => {
    const supers = db.staff.filter((s) => s.role === 'SUPER_ADMIN' && s.active);
    for (const s of supers.slice(1)) await updateStaff(s.id, { active: false });
    const error = await failure(updateStaff(supers[0]!.id, { role: 'STAFF' }));
    expect(error).toMatchObject({ status: 409, code: 'LAST_SUPER_ADMIN' });
  });
});
