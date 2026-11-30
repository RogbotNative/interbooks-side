/**
 * Turns demo records into API responses. Derived fields (counts, names, availability) are computed
 * here on every call, so an action anywhere shows up everywhere at once.
 */
import { OPEN_BATCH_STATUSES, OUTGOING_BATCH_STATUSES } from '@bookz/schemas';
import type {
  AllocationProposal,
  Agent,
  Batch,
  BatchSummary,
  BucketList,
  BucketListSummary,
  Category,
  Copy,
  CopyCounts,
  CopyDetail,
  Dashboard,
  DeliveryTask,
  DeliveryTaskDetail,
  InspectionBatch,
  Payment,
  PaymentDetail,
  Plan,
  ReplenishmentRequest,
  Slot,
  StaffAccount,
  Subscriber,
  SubscriberSummary,
  Tag,
  Title,
  TitleSummary,
} from '../../src/generated/model';
import type {
  BatchRec,
  BucketListRec,
  CopyRec,
  DemoStore,
  PaymentRec,
  PlanRec,
  SubscriberRec,
  TaskRec,
  TitleRec,
} from './store';

const CONDITION_RANK = { LIKE_NEW: 0, GOOD: 1, FAIR: 2 } as const;

export const isOpenBatch = (b: BatchRec) => OPEN_BATCH_STATUSES.includes(b.status);

/* Lookups -------------------------------------------------------------------------------------- */

export const findTitle = (db: DemoStore, id: string) => db.titles.find((t) => t.id === id);
export const findCopy = (db: DemoStore, id: string) => db.copies.find((c) => c.id === id);
export const findSubscriber = (db: DemoStore, id: string) =>
  db.subscribers.find((s) => s.id === id);
export const findBatch = (db: DemoStore, id: string) => db.batches.find((b) => b.id === id);
export const findPlan = (db: DemoStore, id: string) => db.plans.find((p) => p.id === id);
export const findSlot = (db: DemoStore, id: string) => db.slots.find((s) => s.id === id);
export const findAgent = (db: DemoStore, id: string) => db.agents.find((a) => a.id === id);

/** The subscriber's open batch, preferring the one going out or at home. */
export const openBatchOf = (db: DemoStore, subscriberId: string) =>
  outgoingBatchOf(db, subscriberId) ??
  db.batches.find((b) => b.subscriberId === subscriberId && isOpenBatch(b));

/** The batch going out or at home; at most one (BR-03, swap rule). */
export const outgoingBatchOf = (db: DemoStore, subscriberId: string) =>
  db.batches.find(
    (b) => b.subscriberId === subscriberId && OUTGOING_BATCH_STATUSES.includes(b.status),
  );

export const bucketListOf = (db: DemoStore, subscriberId: string) =>
  db.bucketLists.find((l) => l.subscriberId === subscriberId);

const ref = (r: { id: string; name: string }) => ({ id: r.id, name: r.name });

/* Catalogue ------------------------------------------------------------------------------------ */

export function copyCounts(db: DemoStore, titleId: string): CopyCounts {
  const counts: CopyCounts = {
    total: 0,
    available: 0,
    reserved: 0,
    outWithSubscriber: 0,
    inInspection: 0,
    damaged: 0,
    retired: 0,
  };
  for (const c of db.copies) {
    if (c.titleId !== titleId) continue;
    counts.total += 1;
    if (c.status === 'AVAILABLE') counts.available += 1;
    if (c.status === 'RESERVED') counts.reserved += 1;
    if (c.status === 'OUT_WITH_SUBSCRIBER') counts.outWithSubscriber += 1;
    if (c.status === 'IN_INSPECTION') counts.inInspection += 1;
    if (c.status === 'DAMAGED') counts.damaged += 1;
    if (c.status === 'RETIRED') counts.retired += 1;
  }
  return counts;
}

export function titleSummary(db: DemoStore, t: TitleRec): TitleSummary {
  return {
    id: t.id,
    name: t.name,
    authors: t.authors,
    publisher: t.publisher,
    isbn13: t.isbn13,
    coverUrl: t.images[0]?.url ?? null,
    status: t.status,
    categories: t.categoryIds
      .map((id) => db.categories.find((c) => c.id === id))
      .filter((c) => c !== undefined)
      .map(ref),
    copyCounts: copyCounts(db, t.id),
    updatedAt: t.updatedAt,
  };
}

export function title(db: DemoStore, t: TitleRec): Title {
  return {
    ...titleSummary(db, t),
    subtitle: t.subtitle,
    edition: t.edition,
    publishedYear: t.publishedYear,
    pageCount: t.pageCount,
    description: t.description,
    tags: t.tagIds
      .map((id) => db.tags.find((tag) => tag.id === id))
      .filter((tag) => tag !== undefined)
      .map(ref),
    images: t.images.map((image, position) => ({ ...image, position })),
    createdAt: t.createdAt,
  };
}

export function category(db: DemoStore, c: { id: string; name: string; slug: string }): Category {
  return { ...c, titleCount: db.titles.filter((t) => t.categoryIds.includes(c.id)).length };
}

export function tag(db: DemoStore, t: { id: string; name: string }): Tag {
  return { ...t, titleCount: db.titles.filter((title) => title.tagIds.includes(t.id)).length };
}

export function copy(db: DemoStore, c: CopyRec): Copy {
  const t = findTitle(db, c.titleId)!;
  const batch = c.batchId ? findBatch(db, c.batchId) : undefined;
  const holder = batch ? findSubscriber(db, batch.subscriberId) : undefined;
  return {
    id: c.id,
    code: c.code,
    title: ref(t),
    status: c.status,
    condition: c.condition,
    acquiredOn: c.acquiredOn,
    notes: c.notes,
    currentBatch:
      batch && holder
        ? { id: batch.id, reference: batch.reference, subscriberName: holder.name }
        : null,
    updatedAt: c.updatedAt,
  };
}

export function copyDetail(db: DemoStore, c: CopyRec): CopyDetail {
  return { ...copy(db, c), history: [...c.history].reverse() };
}

/* Subscribers and plans ------------------------------------------------------------------------- */

export function plan(db: DemoStore, p: PlanRec): Plan {
  return {
    ...p,
    activeSubscriberCount: db.subscribers.filter(
      (s) =>
        s.subscription?.planId === p.id &&
        s.subscription.status !== 'CANCELLED' &&
        s.subscription.status !== 'EXPIRED',
    ).length,
  };
}

export function subscriberSummary(db: DemoStore, s: SubscriberRec): SubscriberSummary {
  const p = s.subscription ? findPlan(db, s.subscription.planId) : undefined;
  return {
    id: s.id,
    name: s.name,
    phone: s.phone,
    email: s.email,
    status: s.status,
    city: s.address?.city ?? null,
    planName: p?.name ?? null,
    subscriptionStatus: s.subscription?.status ?? null,
    openBatchStatus: openBatchOf(db, s.id)?.status ?? null,
    joinedAt: s.joinedAt,
  };
}

export function subscriber(db: DemoStore, s: SubscriberRec): Subscriber {
  const open = openBatchOf(db, s.id);
  const list = bucketListOf(db, s.id);
  const assigned = s.assignedPlanId ? findPlan(db, s.assignedPlanId) : undefined;
  const p = s.subscription ? findPlan(db, s.subscription.planId) : undefined;
  return {
    ...subscriberSummary(db, s),
    address: s.address,
    consents: s.consents,
    assignedPlan: assigned ? ref(assigned) : null,
    subscription:
      s.subscription && p
        ? {
            id: s.subscription.id,
            plan: ref(p),
            status: s.subscription.status,
            currentPeriodStart: s.subscription.currentPeriodStart,
            currentPeriodEnd: s.subscription.currentPeriodEnd,
            cancelAt: s.subscription.cancelAt,
          }
        : null,
    openBatch: open ? { id: open.id, reference: open.reference, status: open.status } : null,
    bucketList: list ? { id: list.id, status: list.status, itemCount: list.titleIds.length } : null,
    booksOut: db.copies.filter(
      (c) =>
        c.status === 'OUT_WITH_SUBSCRIBER' &&
        c.batchId !== null &&
        findBatch(db, c.batchId)?.subscriberId === s.id,
    ).length,
    statusReason: s.statusReason,
    approvedAt: s.approvedAt,
    deletionRequestedAt: s.deletionRequestedAt,
  };
}

/* Bucket lists and allocation --------------------------------------------------------------------- */

const availableCopiesOf = (db: DemoStore, titleId: string) =>
  db.copies.filter((c) => c.titleId === titleId && c.status === 'AVAILABLE');

export function bucketListSummary(db: DemoStore, l: BucketListRec): BucketListSummary {
  const s = findSubscriber(db, l.subscriberId)!;
  const p = s.subscription ? findPlan(db, s.subscription.planId) : undefined;
  return {
    id: l.id,
    subscriber: ref(s),
    city: s.address?.city ?? null,
    planName: p?.name ?? null,
    booksPerBatch: p?.booksPerBatch ?? null,
    status: l.status,
    itemCount: l.titleIds.length,
    allocatableCount: l.titleIds.filter((id) => availableCopiesOf(db, id).length > 0).length,
    submittedAt: l.submittedAt,
    outgoingBatch: (() => {
      const out = outgoingBatchOf(db, l.subscriberId);
      return out ? { id: out.id, reference: out.reference, status: out.status } : null;
    })(),
  };
}

export function bucketList(db: DemoStore, l: BucketListRec): BucketList {
  return {
    ...bucketListSummary(db, l),
    items: l.titleIds.map((titleId, i) => {
      const t = findTitle(db, titleId)!;
      return {
        priority: i + 1,
        title: ref(t),
        authors: t.authors,
        coverUrl: t.images[0]?.url ?? null,
        availableCopies: availableCopiesOf(db, titleId).length,
      };
    }),
    returnNote: l.returnNote,
    updatedAt: l.updatedAt,
  };
}

/** By priority, the best AVAILABLE copy per title; skips titles with none (BR-02). */
export function allocationProposal(db: DemoStore, l: BucketListRec): AllocationProposal {
  const s = findSubscriber(db, l.subscriberId)!;
  const n = (s.subscription && findPlan(db, s.subscription.planId)?.booksPerBatch) || 6;
  const proposed: string[] = [];
  const items = l.titleIds.map((titleId, i) => {
    const t = findTitle(db, titleId)!;
    const best = availableCopiesOf(db, titleId).sort(
      (a, b) => CONDITION_RANK[a.condition] - CONDITION_RANK[b.condition],
    )[0];
    if (!best) {
      return {
        priority: i + 1,
        title: ref(t),
        copy: null,
        skippedReason: 'NO_AVAILABLE_COPY' as const,
      };
    }
    if (proposed.length >= n) {
      return { priority: i + 1, title: ref(t), copy: null, skippedReason: 'BATCH_FULL' as const };
    }
    proposed.push(best.id);
    return {
      priority: i + 1,
      title: ref(t),
      copy: { id: best.id, code: best.code, condition: best.condition },
      skippedReason: null,
    };
  });
  return {
    bucketListId: l.id,
    subscriber: ref(s),
    booksPerBatch: n,
    items,
    proposedCopyIds: proposed,
    shortBy: Math.max(n - proposed.length, 0),
    hasOutgoingBatch: outgoingBatchOf(db, s.id) !== undefined,
  };
}

/* Batches, replenishment, inspection --------------------------------------------------------------- */

export function batchSummary(db: DemoStore, b: BatchRec): BatchSummary {
  const s = findSubscriber(db, b.subscriberId)!;
  return {
    id: b.id,
    reference: b.reference,
    subscriber: ref(s),
    city: s.address?.city ?? null,
    status: b.status,
    copyCount: b.copyIds.length,
    createdAt: b.createdAt,
    deliveredAt: b.deliveredAt,
    updatedAt: b.updatedAt,
  };
}

function batchItems(db: DemoStore, b: BatchRec) {
  return b.copyIds.map((copyId) => {
    const c = findCopy(db, copyId)!;
    return {
      copyId: c.id,
      code: c.code,
      title: ref(findTitle(db, c.titleId)!),
      copyStatus: c.status,
      condition: c.condition,
      inspection: b.inspections[c.id] ?? null,
    };
  });
}

export function batch(db: DemoStore, b: BatchRec): Batch {
  return {
    ...batchSummary(db, b),
    bucketListId: b.bucketListId,
    items: batchItems(db, b),
    timeline: b.timeline,
    tasks: db.tasks
      .filter((t) => t.deliveryBatchId === b.id || t.pickupBatchId === b.id)
      .map((t) => ({
        id: t.id,
        type: t.type,
        status: t.status,
        date: findSlot(db, t.slotId)!.date,
        agentName: findAgent(db, t.agentId)!.name,
      })),
    cancelReason: b.cancelReason,
  };
}

export function inspectionBatch(db: DemoStore, b: BatchRec): InspectionBatch {
  const items = batchItems(db, b);
  return {
    batchId: b.id,
    reference: b.reference,
    subscriber: ref(findSubscriber(db, b.subscriberId)!),
    returnedAt: b.returnedAt ?? b.updatedAt,
    items,
    pendingCount: items.filter((i) => i.inspection === null).length,
  };
}

export function replenishment(
  db: DemoStore,
  r: DemoStore['replenishments'][number],
): ReplenishmentRequest {
  const s = findSubscriber(db, r.subscriberId)!;
  const b = findBatch(db, r.batchId)!;
  const slot = findSlot(db, r.slotId)!;
  return {
    id: r.id,
    subscriber: ref(s),
    city: s.address?.city ?? null,
    currentBatch: { id: b.id, reference: b.reference },
    billingPeriodStart: r.billingPeriodStart,
    slot: { date: slot.date, startTime: slot.startTime, endTime: slot.endTime },
    status: r.status,
    bucketListStatus: bucketListOf(db, s.id)?.status ?? null,
    taskId: r.taskId,
    requestedAt: r.requestedAt,
  };
}

/* Deliveries --------------------------------------------------------------------------------------- */

export const slotBookings = (db: DemoStore, slotId: string) =>
  db.tasks.filter((t) => t.slotId === slotId && t.status !== 'CANCELLED').length;

export function slot(db: DemoStore, s: DemoStore['slots'][number]): Slot {
  return { ...s, booked: slotBookings(db, s.id) };
}

export function agent(db: DemoStore, a: DemoStore['agents'][number]): Agent {
  return {
    ...a,
    tasksToday: db.tasks.filter(
      (t) =>
        t.agentId === a.id && t.status !== 'CANCELLED' && findSlot(db, t.slotId)?.date === db.today,
    ).length,
  };
}

export function deliveryTask(db: DemoStore, t: TaskRec): DeliveryTask {
  const s = findSubscriber(db, t.subscriberId)!;
  const sl = findSlot(db, t.slotId)!;
  const batchRef = (id: string | null) => {
    const b = id ? findBatch(db, id) : undefined;
    return b ? { id: b.id, reference: b.reference } : null;
  };
  return {
    id: t.id,
    type: t.type,
    status: t.status,
    subscriber: ref(s),
    // Never invented: null once the subscriber's personal data is deleted.
    phone: s.phone,
    address: s.address,
    slot: { date: sl.date, startTime: sl.startTime, endTime: sl.endTime },
    agent: ref(findAgent(db, t.agentId)!),
    deliveryBatch: batchRef(t.deliveryBatchId),
    pickupBatch: batchRef(t.pickupBatchId),
    startedAt: t.startedAt,
    completedAt: t.completedAt,
    failure: t.failure,
    updatedAt: t.updatedAt,
  };
}

export function deliveryTaskDetail(db: DemoStore, t: TaskRec): DeliveryTaskDetail {
  return {
    ...deliveryTask(db, t),
    proofs: t.proofs,
    pickupChecklist: t.checklist.map((item) => {
      const c = findCopy(db, item.copyId)!;
      return {
        copyId: c.id,
        code: c.code,
        title: ref(findTitle(db, c.titleId)!),
        collected: item.collected,
      };
    }),
  };
}

/* Payments, staff, dashboard ----------------------------------------------------------------------- */

export function payment(db: DemoStore, p: PaymentRec): Payment {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { subscriberId, refunds, ...rest } = p;
  return { ...rest, subscriber: ref(findSubscriber(db, subscriberId)!) };
}

export function paymentDetail(db: DemoStore, p: PaymentRec): PaymentDetail {
  const s = findSubscriber(db, p.subscriberId)!;
  return { ...payment(db, p), refunds: p.refunds, subscription: subscriber(db, s).subscription };
}

export function staffAccount(s: DemoStore['staff'][number]): StaffAccount {
  return { ...s };
}

/** Revenue is left out for Staff by the API itself, not just hidden (PRODUCT.md §2). */
export function dashboard(db: DemoStore, canSeeMoney: boolean): Dashboard {
  const month = db.today.slice(0, 7);
  const thisMonth = db.payments.filter((p) => (p.paidAt ?? p.createdAt).slice(0, 7) === month);
  return {
    activeSubscribers: db.subscribers.filter((s) => s.subscription?.status === 'ACTIVE').length,
    pendingApprovals: db.subscribers.filter((s) => s.status === 'PENDING_APPROVAL').length,
    bucketListsAwaitingAllocation: db.bucketLists.filter(
      (l) => l.status === 'SUBMITTED' && !outgoingBatchOf(db, l.subscriberId),
    ).length,
    booksOut: db.copies.filter((c) => c.status === 'OUT_WITH_SUBSCRIBER').length,
    booksAvailable: db.copies.filter((c) => c.status === 'AVAILABLE').length,
    pendingReplenishments: db.replenishments.filter(
      (r) => r.status === 'REQUESTED' || r.status === 'SCHEDULED',
    ).length,
    deliveriesToday: db.tasks.filter(
      (t) => t.status !== 'CANCELLED' && findSlot(db, t.slotId)?.date === db.today,
    ).length,
    awaitingInspection: db.copies.filter((c) => c.status === 'IN_INSPECTION').length,
    failedPaymentsThisMonth: canSeeMoney
      ? thisMonth.filter((p) => p.status === 'FAILED').length
      : null,
    revenueThisMonthPaise: canSeeMoney
      ? thisMonth
          .filter(
            (p) =>
              p.status === 'CAPTURED' ||
              p.status === 'PARTIALLY_REFUNDED' ||
              p.status === 'REFUNDED',
          )
          .reduce((sum, p) => sum + p.amountPaise - p.refundedPaise, 0)
      : null,
    asOf: new Date().toISOString(),
  };
}
