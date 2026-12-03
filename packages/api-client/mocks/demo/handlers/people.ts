import {
  ADMIN_ROLES,
  AgentCreateSchema,
  AgentUpdateSchema,
  AssignPlanSchema,
  EmailSignUpSchema,
  canTransition,
  ListSubscribersQuerySchema,
  LoginRequestSchema,
  OptionalNoteSchema,
  OtpRequestSchema,
  OtpVerifySchema,
  PlanCreateSchema,
  PlanUpdateSchema,
  ReasonInputSchema,
  StaffCreateSchema,
  StaffUpdateSchema,
  SUBSCRIBER_TRANSITIONS,
  type SubscriberStatus,
} from '@bookz/schemas';
import { http } from 'msw';
import { recordAudit } from '../audit';
import {
  apiError,
  found,
  handle,
  illegal,
  json,
  matches,
  noContent,
  page,
  readBody,
  readQuery,
  requireRole,
  roleOf,
} from '../respond';
import type { DemoStore, SubscriberRec } from '../store';
import {
  agent,
  findPlan,
  openBatchOf,
  plan,
  staffAccount,
  subscriber,
  subscriberSummary,
} from '../views';

const API = '*/v1';
const SA = ['SUPER_ADMIN'] as const;

function meFor(db: DemoStore, request: Request) {
  const role = roleOf(request);
  const s = db.staff.find((x) => x.role === role && x.active) ?? db.staff[0]!;
  return { id: s.id, name: s.name, email: s.email, phone: null, role: s.role };
}

function session(db: DemoStore, request: Request) {
  return {
    accessToken: `demo.${db.rng.string.alphanumeric({ length: 32 })}`,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    user: meFor(db, request),
  };
}

/** One subscriber action through SUBSCRIBER_TRANSITIONS (PRODUCT.md §4.4). */
function move(
  db: DemoStore,
  request: Request,
  record: SubscriberRec,
  to: SubscriberStatus,
  verb: string,
  reason: string | null,
) {
  if (!canTransition(SUBSCRIBER_TRANSITIONS, record.status, to)) {
    return illegal(`A ${record.status} subscriber can't be ${verb}.`, { from: record.status, to });
  }
  const before = record.status;
  record.status = to;
  if (to === 'APPROVED' && record.approvedAt === null) record.approvedAt = new Date().toISOString();
  if (to === 'REJECTED' || to === 'SUSPENDED') record.statusReason = reason;
  if (to === 'APPROVED') record.statusReason = null;
  recordAudit(db, request, {
    action: `subscriber.${verb === 'approved' ? 'approve' : verb === 'rejected' ? 'reject' : verb === 'suspended' ? 'suspend' : 'reinstate'}`,
    entityType: 'SUBSCRIBER',
    entityId: record.id,
    summary: `${verb[0]!.toUpperCase()}${verb.slice(1)} ${record.name}${reason ? `: ${reason}` : ''}`,
    before: { status: before },
    after: { status: to },
  });
  return json(subscriber(db, record));
}

export const peopleHandlers = [
  /* Auth (mock mode signs anyone in as the demo account for their role) -------------------- */
  http.post(
    `${API}/auth/login`,
    handle(async ({ request, db }) => {
      const body = await readBody(request, LoginRequestSchema);
      const account = db.staff.find((s) => s.email === body.email.toLowerCase() && s.active);
      if (!account) return apiError(401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
      const headers = new Headers(request.headers);
      headers.set('x-bookz-demo-role', account.role);
      return json(session(db, new Request(request.url, { headers })));
    }),
  ),
  http.post(
    `${API}/auth/refresh`,
    handle(({ request, db }) => json(session(db, request))),
  ),
  http.post(`${API}/auth/logout`, () => noContent()),
  http.get(
    `${API}/auth/me`,
    handle(({ request, db }) => json(meFor(db, request))),
  ),
  // Mobile sign-in. Mock mode never sends an SMS: the demo code is 123456, and any other is refused.
  http.post(
    `${API}/auth/otp/request`,
    handle(async ({ request, db }) => {
      await readBody(request, OtpRequestSchema);
      const now = Date.now();
      return json(
        {
          challengeId: db.rng.string.uuid(),
          expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
          resendAvailableAt: new Date(now + 30 * 1000).toISOString(),
          resendsLeft: 3,
          codeLength: 6,
        },
        202,
      );
    }),
  ),
  http.post(
    `${API}/auth/otp/verify`,
    handle(async ({ request, db }) => {
      const body = await readBody(request, OtpVerifySchema);
      if (body.code !== '123456') return apiError(401, 'OTP_INVALID', 'That code is not right.');
      const subscriber = db.subscribers.find((s) => s.status === 'APPROVED' && s.phone)!;
      return json({
        accessToken: `demo.${db.rng.string.alphanumeric({ length: 32 })}`,
        accessTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        refreshToken: `demo-refresh.${db.rng.string.alphanumeric({ length: 32 })}`,
        user: {
          id: subscriber.id,
          name: subscriber.name,
          email: subscriber.email,
          phone: subscriber.phone,
          role: 'SUBSCRIBER' as const,
        },
      });
    }),
  ),
  http.post(
    `${API}/auth/signup`,
    handle(async ({ request, db }) => {
      const body = await readBody(request, EmailSignUpSchema);
      if (db.subscribers.some((s) => s.email === body.email.toLowerCase())) {
        return apiError(409, 'CONFLICT', 'An account with this email exists.');
      }
      return json(
        {
          accessToken: `demo.${db.rng.string.alphanumeric({ length: 32 })}`,
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          refreshToken: `demo-refresh.${db.rng.string.alphanumeric({ length: 32 })}`,
          user: {
            id: db.rng.string.uuid(),
            name: body.name,
            email: body.email.toLowerCase(),
            phone: null,
            role: 'SUBSCRIBER' as const,
          },
        },
        201,
      );
    }),
  ),
  http.post(`${API}/auth/password-reset`, () => new Response(null, { status: 202 })),
  http.post(`${API}/auth/password-reset/confirm`, () => noContent()),

  /* Subscribers ---------------------------------------------------------------------------- */
  http.get(
    `${API}/admin/subscribers`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListSubscribersQuerySchema);
      const items = db.subscribers
        .filter((s) => matches(q.q, s.name, s.phone, s.email))
        .filter((s) => !q.status || s.status === q.status)
        .filter((s) => !q.subscriptionStatus || s.subscription?.status === q.subscriptionStatus)
        .filter((s) => !q.planId || s.subscription?.planId === q.planId)
        .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
        .map((s) => subscriberSummary(db, s));
      return json(page(items, q));
    }),
  ),

  http.get(
    `${API}/admin/subscribers/:subscriberId`,
    handle<{ subscriberId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        subscriber(
          db,
          found(
            db.subscribers.find((s) => s.id === params.subscriberId),
            'subscriber',
          ),
        ),
      );
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/approve`,
    handle<{ subscriberId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      await readBody(request, OptionalNoteSchema);
      if (record.status !== 'PENDING_APPROVAL')
        return illegal('Only a pending subscriber can be approved.');
      return move(db, request, record, 'APPROVED', 'approved', null);
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/reject`,
    handle<{ subscriberId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      const body = await readBody(request, ReasonInputSchema);
      return move(db, request, record, 'REJECTED', 'rejected', body.reason);
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/suspend`,
    handle<{ subscriberId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      const body = await readBody(request, ReasonInputSchema);
      return move(db, request, record, 'SUSPENDED', 'suspended', body.reason);
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/reinstate`,
    handle<{ subscriberId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      await readBody(request, OptionalNoteSchema);
      if (record.status !== 'SUSPENDED')
        return illegal('Only a suspended subscriber can be reinstated.');
      return move(db, request, record, 'APPROVED', 'reinstated', null);
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/plan`,
    handle<{ subscriberId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      const body = await readBody(request, AssignPlanSchema);
      const p = found(findPlan(db, body.planId), 'plan');
      if (!p.active) return apiError(409, 'PLAN_INACTIVE', 'This plan is no longer offered.');
      if (record.status === 'DELETED' || record.status === 'REJECTED') {
        return illegal(`A ${record.status} subscriber can't be given a plan.`);
      }
      record.assignedPlanId = p.id;
      recordAudit(db, request, {
        action: 'subscriber.assign_plan',
        entityType: 'SUBSCRIBER',
        entityId: record.id,
        summary: `Assigned ${p.name} to ${record.name}`,
        after: { planId: p.id },
      });
      return json(subscriber(db, record));
    }),
  ),

  http.post(
    `${API}/admin/subscribers/:subscriberId/complete-deletion`,
    handle<{ subscriberId: string }>(({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.subscribers.find((s) => s.id === params.subscriberId),
        'subscriber',
      );
      if (!canTransition(SUBSCRIBER_TRANSITIONS, record.status, 'DELETED')) {
        return illegal('Only a subscriber who asked for deletion can be deleted.');
      }
      if (openBatchOf(db, record.id)) {
        return apiError(409, 'BOOKS_STILL_OUT', 'Books are still out with this subscriber.');
      }
      Object.assign(record, {
        status: 'DELETED',
        name: 'Deleted subscriber',
        phone: null,
        email: null,
        address: null,
        consents: [],
      });
      recordAudit(db, request, {
        action: 'subscriber.delete',
        entityType: 'SUBSCRIBER',
        entityId: record.id,
        summary: 'Deleted a subscriber’s personal data (payments kept)',
      });
      return json(subscriber(db, record));
    }),
  ),

  /* Plans ---------------------------------------------------------------------------------- */
  http.get(
    `${API}/admin/plans`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      return json({ items: db.plans.map((p) => plan(db, p)) });
    }),
  ),

  http.post(
    `${API}/admin/plans`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, PlanCreateSchema);
      const now = new Date().toISOString();
      const record = {
        id: db.rng.string.uuid(),
        description: null,
        ...body,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      db.plans.push(record);
      recordAudit(db, request, {
        action: 'plan.create',
        entityType: 'PLAN',
        entityId: record.id,
        summary: `Created plan ${record.name}`,
        after: { ...body },
      });
      return json(plan(db, record), 201);
    }),
  ),

  http.get(
    `${API}/admin/plans/:planId`,
    handle<{ planId: string }>(({ request, params, db }) => {
      requireRole(request, SA);
      return json(plan(db, found(findPlan(db, params.planId), 'plan')));
    }),
  ),

  http.patch(
    `${API}/admin/plans/:planId`,
    handle<{ planId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(findPlan(db, params.planId), 'plan');
      const body = await readBody(request, PlanUpdateSchema);
      const before = {
        booksPerBatch: record.booksPerBatch,
        monthlyFeePaise: record.monthlyFeePaise,
        depositPaise: record.depositPaise,
      };
      Object.assign(record, body, { updatedAt: new Date().toISOString() });
      recordAudit(db, request, {
        action: 'plan.update',
        entityType: 'PLAN',
        entityId: record.id,
        summary: `Edited plan ${record.name}`,
        before,
        after: { ...body },
      });
      return json(plan(db, record));
    }),
  ),

  ...(['deactivate', 'activate'] as const).map((verb) =>
    http.post(
      `${API}/admin/plans/:planId/${verb}`,
      handle<{ planId: string }>(({ request, params, db }) => {
        requireRole(request, SA);
        const record = found(findPlan(db, params.planId), 'plan');
        record.active = verb === 'activate';
        record.updatedAt = new Date().toISOString();
        recordAudit(db, request, {
          action: `plan.${verb}`,
          entityType: 'PLAN',
          entityId: record.id,
          summary: `${verb === 'activate' ? 'Activated' : 'Deactivated'} plan ${record.name}`,
        });
        return json(plan(db, record));
      }),
    ),
  ),

  /* Staff ---------------------------------------------------------------------------------- */
  http.get(
    `${API}/admin/staff`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      return json({ items: db.staff.map(staffAccount) });
    }),
  ),

  http.post(
    `${API}/admin/staff`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, StaffCreateSchema);
      if (db.staff.some((s) => s.email === body.email.toLowerCase())) {
        return apiError(409, 'CONFLICT', 'An account with this email exists.');
      }
      const record = {
        id: db.rng.string.uuid(),
        name: body.name,
        email: body.email.toLowerCase(),
        role: body.role,
        active: true,
        lastSignInAt: null,
        createdAt: new Date().toISOString(),
      };
      db.staff.push(record);
      recordAudit(db, request, {
        action: 'staff.create',
        entityType: 'STAFF',
        entityId: record.id,
        summary: `Added ${record.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Staff'} ${record.name}`,
      });
      return json(staffAccount(record), 201);
    }),
  ),

  http.patch(
    `${API}/admin/staff/:staffId`,
    handle<{ staffId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.staff.find((s) => s.id === params.staffId),
        'staff account',
      );
      const body = await readBody(request, StaffUpdateSchema);
      const losesSuperAdmin =
        record.role === 'SUPER_ADMIN' &&
        record.active &&
        (body.role === 'STAFF' || body.active === false);
      const otherSuperAdmins = db.staff.filter(
        (s) => s.id !== record.id && s.role === 'SUPER_ADMIN' && s.active,
      ).length;
      if (losesSuperAdmin && otherSuperAdmins === 0) {
        return apiError(409, 'LAST_SUPER_ADMIN', 'Keep at least one active Super Admin.');
      }
      Object.assign(record, body);
      recordAudit(db, request, {
        action: 'staff.update',
        entityType: 'STAFF',
        entityId: record.id,
        summary: `Updated ${record.name}`,
        after: { ...body },
      });
      return json(staffAccount(record));
    }),
  ),

  /* Agents --------------------------------------------------------------------------------- */
  http.get(
    `${API}/admin/agents`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json({ items: db.agents.map((a) => agent(db, a)) });
    }),
  ),

  http.post(
    `${API}/admin/agents`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, AgentCreateSchema);
      if (db.agents.some((a) => a.phone === body.phone)) {
        return apiError(409, 'CONFLICT', 'An agent with this phone number exists.');
      }
      const record = {
        id: db.rng.string.uuid(),
        name: body.name,
        phone: body.phone,
        email: body.email ?? null,
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.agents.push(record);
      recordAudit(db, request, {
        action: 'agent.create',
        entityType: 'AGENT',
        entityId: record.id,
        summary: `Added agent ${record.name}`,
      });
      return json(agent(db, record), 201);
    }),
  ),

  http.patch(
    `${API}/admin/agents/:agentId`,
    handle<{ agentId: string }>(async ({ request, params, db }) => {
      requireRole(request, SA);
      const record = found(
        db.agents.find((a) => a.id === params.agentId),
        'agent',
      );
      const body = await readBody(request, AgentUpdateSchema);
      Object.assign(record, body);
      recordAudit(db, request, {
        action: 'agent.update',
        entityType: 'AGENT',
        entityId: record.id,
        summary: `Updated agent ${record.name}`,
        after: { ...body },
      });
      return json(agent(db, record));
    }),
  ),
];
