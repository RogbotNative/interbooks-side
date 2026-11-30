import {
  ADMIN_ROLES,
  BATCH_TRANSITIONS,
  BUCKET_LIST_TRANSITIONS,
  CancelBatchSchema,
  canTransition,
  ConfirmAllocationSchema,
  COPY_TRANSITIONS,
  INSPECTION_OUTCOME_COPY_STATUS,
  ListBatchesQuerySchema,
  ListBucketListsQuerySchema,
  ListInspectionQueueQuerySchema,
  ListReplenishmentsQuerySchema,
  RecordInspectionSchema,
  ReturnBucketListSchema,
} from '@bookz/schemas';
import { http } from 'msw';
import { actorName, recordAudit } from '../audit';
import {
  apiError,
  found,
  handle,
  illegal,
  json,
  matches,
  page,
  readBody,
  readQuery,
  requireRole,
} from '../respond';
import { batchReference, photoUrl, type BatchRec } from '../store';
import {
  allocationProposal,
  batch,
  batchSummary,
  bucketList,
  bucketListSummary,
  findBatch,
  findPlan,
  findSlot,
  findSubscriber,
  inspectionBatch,
  outgoingBatchOf,
  replenishment,
} from '../views';

const API = '*/v1/admin';

export const batchHandlers = [
  /* Bucket lists --------------------------------------------------------------------------- */
  http.get(
    `${API}/bucket-lists`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListBucketListsQuerySchema);
      const status = q.status ?? 'SUBMITTED';
      const items = db.bucketLists
        .filter((l) => l.status === status)
        .filter((l) => {
          if (!q.queue) return true;
          const allocated = outgoingBatchOf(db, l.subscriberId) !== undefined;
          return l.status === 'SUBMITTED' && (q.queue === 'ALLOCATED') === allocated;
        })
        .filter((l) => {
          const s = findSubscriber(db, l.subscriberId);
          return matches(q.q, s?.name, s?.phone);
        })
        .sort((a, b) => (a.submittedAt ?? a.updatedAt).localeCompare(b.submittedAt ?? b.updatedAt))
        .map((l) => bucketListSummary(db, l));
      return json(page(items, q));
    }),
  ),

  http.get(
    `${API}/bucket-lists/:bucketListId`,
    handle<{ bucketListId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        bucketList(
          db,
          found(
            db.bucketLists.find((l) => l.id === params.bucketListId),
            'bucket list',
          ),
        ),
      );
    }),
  ),

  http.post(
    `${API}/bucket-lists/:bucketListId/return`,
    handle<{ bucketListId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const list = found(
        db.bucketLists.find((l) => l.id === params.bucketListId),
        'bucket list',
      );
      const body = await readBody(request, ReturnBucketListSchema);
      if (!canTransition(BUCKET_LIST_TRANSITIONS, list.status, 'RETURNED_TO_SUBSCRIBER')) {
        return illegal('Only a submitted bucket list can be returned.');
      }
      const pending = db.batches.find(
        (b) => b.bucketListId === list.id && b.status === 'CONFIRMED',
      );
      if (pending)
        return illegal(`Batch ${pending.reference} was allocated from this list; cancel it first.`);
      list.status = 'RETURNED_TO_SUBSCRIBER';
      list.returnNote = body.note;
      list.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'bucket_list.return',
        entityType: 'BUCKET_LIST',
        entityId: list.id,
        summary: `Returned a bucket list: ${body.note}`,
      });
      return json(bucketList(db, list));
    }),
  ),

  http.get(
    `${API}/bucket-lists/:bucketListId/allocation-proposal`,
    handle<{ bucketListId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const list = found(
        db.bucketLists.find((l) => l.id === params.bucketListId),
        'bucket list',
      );
      if (list.status !== 'SUBMITTED') {
        return apiError(
          409,
          'BUCKET_LIST_NOT_SUBMITTED',
          'Only a submitted bucket list can be allocated.',
        );
      }
      return json(allocationProposal(db, list));
    }),
  ),

  /* Batches -------------------------------------------------------------------------------- */
  http.get(
    `${API}/batches`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListBatchesQuerySchema);
      const items = db.batches
        .filter((b) => !q.status || b.status === q.status)
        .filter((b) => !q.subscriberId || b.subscriberId === q.subscriberId)
        .filter((b) => matches(q.q, b.reference, findSubscriber(db, b.subscriberId)?.name))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((b) => batchSummary(db, b));
      return json(page(items, q));
    }),
  ),

  /**
   * Confirm allocation. The real API does this in one transaction with row locks (hard rule 5);
   * the demo applies the same checks in the same order.
   */
  http.post(
    `${API}/batches`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, ConfirmAllocationSchema);
      const list = found(
        db.bucketLists.find((l) => l.id === body.bucketListId),
        'bucket list',
      );
      if (list.status !== 'SUBMITTED') {
        return apiError(
          409,
          'BUCKET_LIST_NOT_SUBMITTED',
          'Only a submitted bucket list can be allocated.',
        );
      }
      const s = found(findSubscriber(db, list.subscriberId), 'subscriber');
      if (s.status !== 'APPROVED' || s.subscription?.status !== 'ACTIVE') {
        return illegal(
          'Only an approved subscriber with an active subscription gets a batch (BR-06).',
        );
      }
      // BR-03 (swap rule): one batch going out or at home at a time; one coming back is fine.
      const open = outgoingBatchOf(db, s.id);
      if (open) {
        return apiError(
          409,
          'OPEN_BATCH_EXISTS',
          `${s.name} already has an open batch (${open.reference}).`,
          { batchId: open.id },
        );
      }
      const n = findPlan(db, s.subscription.planId)!.booksPerBatch;
      if (body.copyIds.length > n) {
        return apiError(409, 'BATCH_TOO_LARGE', `The plan allows ${n} books per batch.`, {
          booksPerBatch: n,
        });
      }
      if (body.copyIds.length < n && !body.allowShort) {
        return apiError(
          400,
          'VALIDATION_FAILED',
          `This batch is ${n - body.copyIds.length} short; confirm it as short to continue.`,
          { booksPerBatch: n },
        );
      }
      const chosen = body.copyIds.map((id) => db.copies.find((c) => c.id === id));
      const unavailable = body.copyIds.filter((id, i) => chosen[i]?.status !== 'AVAILABLE');
      if (unavailable.length > 0) {
        return apiError(
          409,
          'COPY_NOT_AVAILABLE',
          'Some copies were taken meanwhile; refresh the proposal.',
          { copyIds: unavailable },
        );
      }
      const titleIds = chosen.map((c) => c!.titleId);
      if (
        titleIds.some((t) => !list.titleIds.includes(t)) ||
        new Set(titleIds).size !== titleIds.length
      ) {
        return apiError(
          409,
          'CONFLICT',
          'Pick one copy per title, from titles in this bucket list.',
        );
      }
      const now = new Date().toISOString();
      const by = actorName(db, request);
      const record: BatchRec = {
        id: db.rng.string.uuid(),
        reference: batchReference(db.nextBatchNumber++),
        subscriberId: s.id,
        bucketListId: list.id,
        status: 'CONFIRMED',
        copyIds: body.copyIds,
        createdAt: now,
        deliveredAt: null,
        returnedAt: null,
        updatedAt: now,
        timeline: [
          {
            status: 'CONFIRMED',
            at: now,
            note: body.copyIds.length < n ? `Short by ${n - body.copyIds.length}` : null,
          },
        ],
        cancelReason: null,
        inspections: {},
      };
      for (const c of chosen) {
        c!.history.push({
          at: now,
          from: c!.status,
          to: 'RESERVED',
          note: `Allocated to ${record.reference}`,
          actorName: by,
        });
        c!.status = 'RESERVED';
        c!.batchId = record.id;
        c!.updatedAt = now;
      }
      db.batches.push(record);
      recordAudit(db, request, {
        action: 'batch.confirm',
        entityType: 'BATCH',
        entityId: record.id,
        summary: `Confirmed ${record.reference} for ${s.name} (${record.copyIds.length} copies)`,
        after: { status: 'CONFIRMED', copyIds: record.copyIds },
      });
      return json(batch(db, record), 201);
    }),
  ),

  http.get(
    `${API}/batches/:batchId`,
    handle<{ batchId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(batch(db, found(findBatch(db, params.batchId), 'batch')));
    }),
  ),

  http.post(
    `${API}/batches/:batchId/cancel`,
    handle<{ batchId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(findBatch(db, params.batchId), 'batch');
      const body = await readBody(request, CancelBatchSchema);
      if (!canTransition(BATCH_TRANSITIONS, record.status, 'CANCELLED')) {
        return illegal(`A ${record.status} batch can't be cancelled; only CONFIRMED ones can.`, {
          from: record.status,
        });
      }
      const started = db.tasks.find(
        (t) => t.deliveryBatchId === record.id && t.status === 'ASSIGNED' && t.startedAt !== null,
      );
      if (started)
        return apiError(409, 'TASK_ALREADY_STARTED', 'The delivery has already started.');
      const now = new Date().toISOString();
      const by = actorName(db, request);
      for (const copyId of record.copyIds) {
        const c = db.copies.find((x) => x.id === copyId)!;
        if (!canTransition(COPY_TRANSITIONS, c.status, 'AVAILABLE')) continue;
        c.history.push({
          at: now,
          from: c.status,
          to: 'AVAILABLE',
          note: `${record.reference} cancelled`,
          actorName: by,
        });
        c.status = 'AVAILABLE';
        c.batchId = null;
        c.updatedAt = now;
      }
      db.tasks
        .filter((t) => t.deliveryBatchId === record.id && t.status === 'ASSIGNED')
        .forEach((t) => Object.assign(t, { status: 'CANCELLED', updatedAt: now }));
      record.status = 'CANCELLED';
      record.cancelReason = body.reason;
      record.updatedAt = now;
      record.timeline.push({ status: 'CANCELLED', at: now, note: body.reason });
      recordAudit(db, request, {
        action: 'batch.cancel',
        entityType: 'BATCH',
        entityId: record.id,
        summary: `Cancelled ${record.reference}: ${body.reason}`,
        before: { status: 'CONFIRMED' },
        after: { status: 'CANCELLED' },
      });
      return json(batch(db, record));
    }),
  ),

  /* Replenishment -------------------------------------------------------------------------- */
  http.get(
    `${API}/replenishment-requests`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListReplenishmentsQuerySchema);
      const items = db.replenishments
        .filter((r) => !q.status || r.status === q.status)
        .filter((r) => !q.date || findSlot(db, r.slotId)?.date === q.date)
        .filter((r) => matches(q.q, findSubscriber(db, r.subscriberId)?.name))
        .map((r) => replenishment(db, r))
        .sort((a, b) =>
          `${a.slot.date}${a.slot.startTime}`.localeCompare(`${b.slot.date}${b.slot.startTime}`),
        );
      return json(page(items, q));
    }),
  ),

  http.get(
    `${API}/replenishment-requests/:requestId`,
    handle<{ requestId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        replenishment(
          db,
          found(
            db.replenishments.find((r) => r.id === params.requestId),
            'replenishment request',
          ),
        ),
      );
    }),
  ),

  /* Inspection ----------------------------------------------------------------------------- */
  http.get(
    `${API}/inspections`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListInspectionQueueQuerySchema);
      const items = db.batches
        .filter((b) => b.status === 'RETURNED')
        .filter((b) => matches(q.q, b.reference, findSubscriber(db, b.subscriberId)?.name))
        .sort((a, b) => (a.returnedAt ?? '').localeCompare(b.returnedAt ?? ''))
        .map((b) => inspectionBatch(db, b));
      return json(page(items, q));
    }),
  ),

  http.get(
    `${API}/inspections/:batchId`,
    handle<{ batchId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(findBatch(db, params.batchId), 'batch');
      if (record.status !== 'RETURNED' && record.status !== 'CLOSED')
        return illegal('This batch has not come back yet.');
      return json(inspectionBatch(db, record));
    }),
  ),

  http.post(
    `${API}/inspections/:batchId/copies/:copyId`,
    handle<{ batchId: string; copyId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(findBatch(db, params.batchId), 'batch');
      const body = await readBody(request, RecordInspectionSchema);
      if (record.status !== 'RETURNED')
        return illegal(`A ${record.status} batch isn't waiting for inspection.`);
      if (!record.copyIds.includes(params.copyId))
        return apiError(404, 'NOT_FOUND', 'This copy is not in the batch.');
      const c = db.copies.find((x) => x.id === params.copyId)!;
      if (record.inspections[c.id] || c.status !== 'IN_INSPECTION')
        return illegal('This copy has already been inspected.');
      const to = INSPECTION_OUTCOME_COPY_STATUS[body.outcome];
      const now = new Date().toISOString();
      const by = actorName(db, request);
      record.inspections[c.id] = {
        outcome: body.outcome,
        note: body.note ?? null,
        photoUrl: body.photoKey ? photoUrl(`${c.code} · inspection photo`) : null,
        inspectedAt: now,
        inspectedByName: by,
      };
      c.history.push({
        at: now,
        from: c.status,
        to,
        note: body.note ?? 'Inspected: good',
        actorName: by,
      });
      c.status = to;
      c.batchId = null;
      if (body.outcome === 'GOOD' && body.condition) c.condition = body.condition;
      c.updatedAt = now;
      recordAudit(db, request, {
        action: `copy.inspect_${body.outcome.toLowerCase()}`,
        entityType: 'COPY',
        entityId: c.id,
        summary: `${c.code} inspected: ${body.outcome.toLowerCase()}${body.note ? ` (${body.note})` : ''}`,
        before: { status: 'IN_INSPECTION' },
        after: { status: to },
      });
      if (record.copyIds.every((id) => record.inspections[id])) {
        record.status = 'CLOSED';
        record.timeline.push({ status: 'CLOSED', at: now, note: 'Every copy inspected' });
      }
      record.updatedAt = now;
      return json(inspectionBatch(db, record));
    }),
  ),
];
