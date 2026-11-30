import {
  ADMIN_ROLES,
  CancelTaskSchema,
  canTransition,
  DELIVERY_TASK_TRANSITIONS,
  DeliveryTaskCreateSchema,
  ListDeliveryTasksQuerySchema,
  ListSlotsQuerySchema,
  ReassignTaskSchema,
  RescheduleTaskSchema,
} from '@bookz/schemas';
import { http } from 'msw';
import { recordAudit } from '../audit';
import {
  apiError,
  found,
  handle,
  illegal,
  json,
  page,
  readBody,
  readQuery,
  requireRole,
} from '../respond';
import type { DemoStore, TaskRec } from '../store';
import {
  deliveryTask,
  deliveryTaskDetail,
  findAgent,
  findBatch,
  findSlot,
  slot,
  slotBookings,
} from '../views';

const API = '*/v1/admin';

function checkSlotAndAgent(db: DemoStore, slotId: string, agentId: string | undefined) {
  const s = findSlot(db, slotId);
  if (!s) return apiError(404, 'NOT_FOUND', 'No such slot.');
  if (s.date < db.today) return illegal('That slot is in the past.');
  if (slotBookings(db, s.id) >= s.capacity) return apiError(409, 'SLOT_FULL', 'That slot is full.');
  if (agentId !== undefined) {
    const a = findAgent(db, agentId);
    if (!a) return apiError(404, 'NOT_FOUND', 'No such agent.');
    if (!a.active) return illegal(`${a.name} is inactive.`);
  }
  return null;
}

export const deliveryHandlers = [
  http.get(
    `${API}/slots`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListSlotsQuerySchema);
      const items = db.slots
        .filter((s) => s.date >= q.from && s.date <= q.to)
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
        .map((s) => slot(db, s));
      return json({ items });
    }),
  ),

  http.get(
    `${API}/delivery-tasks`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListDeliveryTasksQuerySchema);
      const date = q.date ?? db.today;
      const items = db.tasks
        .filter((t) => findSlot(db, t.slotId)?.date === date)
        .filter((t) => !q.agentId || t.agentId === q.agentId)
        .filter((t) => !q.status || t.status === q.status)
        .filter((t) => !q.type || t.type === q.type)
        .map((t) => deliveryTask(db, t))
        .sort(
          (a, b) =>
            a.slot.startTime.localeCompare(b.slot.startTime) ||
            a.agent.name.localeCompare(b.agent.name),
        );
      return json(page(items, q));
    }),
  ),

  http.post(
    `${API}/delivery-tasks`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, DeliveryTaskCreateSchema);
      const problem = checkSlotAndAgent(db, body.slotId, body.agentId);
      if (problem) return problem;
      const out = body.deliveryBatchId ? found(findBatch(db, body.deliveryBatchId), 'batch') : null;
      const back = body.pickupBatchId ? found(findBatch(db, body.pickupBatchId), 'batch') : null;
      if (out && out.status !== 'CONFIRMED')
        return illegal(`Batch ${out.reference} is ${out.status}; only CONFIRMED batches go out.`);
      if (out && db.tasks.some((t) => t.deliveryBatchId === out.id && t.status === 'ASSIGNED')) {
        return apiError(409, 'CONFLICT', `Batch ${out.reference} already has a delivery task.`);
      }
      if (back && back.status !== 'DELIVERED' && back.status !== 'PICKUP_SCHEDULED') {
        return illegal(
          `Batch ${back.reference} is ${back.status}; only a delivered batch can be picked up.`,
        );
      }
      if (back && db.tasks.some((t) => t.pickupBatchId === back.id && t.status === 'ASSIGNED')) {
        return apiError(409, 'CONFLICT', `Batch ${back.reference} already has a pickup task.`);
      }
      if (out && back && out.subscriberId !== back.subscriberId) {
        return apiError(400, 'VALIDATION_FAILED', 'A swap is for one subscriber.');
      }
      const subscriberId = (out ?? back)!.subscriberId;
      const now = new Date().toISOString();
      const task: TaskRec = {
        id: db.rng.string.uuid(),
        type: body.type,
        status: 'ASSIGNED',
        subscriberId,
        slotId: body.slotId,
        agentId: body.agentId,
        deliveryBatchId: out?.id ?? null,
        pickupBatchId: back?.id ?? null,
        startedAt: null,
        completedAt: null,
        failure: null,
        updatedAt: now,
        proofs: [],
        checklist: [],
      };
      db.tasks.push(task);
      if (back && back.status === 'DELIVERED') {
        // A final pickup (DECISION-05) or a pickup for a replenishment: DELIVERED → PICKUP_SCHEDULED.
        back.status = 'PICKUP_SCHEDULED';
        back.updatedAt = now;
        back.timeline.push({ status: 'PICKUP_SCHEDULED', at: now, note: 'Pickup assigned' });
      }
      const request_ = back
        ? db.replenishments.find((r) => r.batchId === back.id && r.status === 'REQUESTED')
        : undefined;
      if (request_) {
        request_.status = 'SCHEDULED';
        request_.taskId = task.id;
      }
      recordAudit(db, request, {
        action: 'task.create',
        entityType: 'DELIVERY_TASK',
        entityId: task.id,
        summary: `Assigned a ${task.type.toLowerCase()} to ${findAgent(db, task.agentId)!.name}`,
      });
      return json(deliveryTask(db, task), 201);
    }),
  ),

  http.get(
    `${API}/delivery-tasks/:taskId`,
    handle<{ taskId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        deliveryTaskDetail(
          db,
          found(
            db.tasks.find((t) => t.id === params.taskId),
            'task',
          ),
        ),
      );
    }),
  ),

  http.post(
    `${API}/delivery-tasks/:taskId/reassign`,
    handle<{ taskId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const task = found(
        db.tasks.find((t) => t.id === params.taskId),
        'task',
      );
      const body = await readBody(request, ReassignTaskSchema);
      if (task.status !== 'ASSIGNED') return illegal(`A ${task.status} task can't be reassigned.`);
      if (task.startedAt)
        return apiError(409, 'TASK_ALREADY_STARTED', 'The agent has already started this task.');
      const a = found(findAgent(db, body.agentId), 'agent');
      if (!a.active) return illegal(`${a.name} is inactive.`);
      task.agentId = a.id;
      task.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'task.reassign',
        entityType: 'DELIVERY_TASK',
        entityId: task.id,
        summary: `Reassigned a ${task.type.toLowerCase()} to ${a.name}`,
      });
      return json(deliveryTask(db, task));
    }),
  ),

  http.post(
    `${API}/delivery-tasks/:taskId/reschedule`,
    handle<{ taskId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const task = found(
        db.tasks.find((t) => t.id === params.taskId),
        'task',
      );
      const body = await readBody(request, RescheduleTaskSchema);
      if (!canTransition(DELIVERY_TASK_TRANSITIONS, task.status, 'ASSIGNED')) {
        return illegal('Only a failed task can be rescheduled.', { from: task.status });
      }
      const problem = checkSlotAndAgent(db, body.slotId, body.agentId);
      if (problem) return problem;
      Object.assign(task, {
        status: 'ASSIGNED',
        slotId: body.slotId,
        agentId: body.agentId ?? task.agentId,
        startedAt: null,
        failure: null,
        updatedAt: new Date().toISOString(),
      });
      recordAudit(db, request, {
        action: 'task.reschedule',
        entityType: 'DELIVERY_TASK',
        entityId: task.id,
        summary: `Rescheduled a ${task.type.toLowerCase()} for ${findSlot(db, task.slotId)!.date}`,
      });
      return json(deliveryTask(db, task));
    }),
  ),

  http.post(
    `${API}/delivery-tasks/:taskId/cancel`,
    handle<{ taskId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const task = found(
        db.tasks.find((t) => t.id === params.taskId),
        'task',
      );
      const body = await readBody(request, CancelTaskSchema);
      if (!canTransition(DELIVERY_TASK_TRANSITIONS, task.status, 'CANCELLED')) {
        return illegal(`A ${task.status} task can't be cancelled.`, { from: task.status });
      }
      if (task.startedAt)
        return apiError(409, 'TASK_ALREADY_STARTED', 'The agent has already started this task.');
      task.status = 'CANCELLED';
      task.updatedAt = new Date().toISOString();
      const linked = db.replenishments.find(
        (r) => r.taskId === task.id && r.status === 'SCHEDULED',
      );
      if (linked) {
        linked.status = 'REQUESTED';
        linked.taskId = null;
      }
      recordAudit(db, request, {
        action: 'task.cancel',
        entityType: 'DELIVERY_TASK',
        entityId: task.id,
        summary: `Cancelled a ${task.type.toLowerCase()}: ${body.reason}`,
      });
      return json(deliveryTask(db, task));
    }),
  ),
];
