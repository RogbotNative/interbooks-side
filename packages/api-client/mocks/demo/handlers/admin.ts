import {
  ADMIN_ROLES,
  AdBannerInputSchema,
  AnnouncementCreateSchema,
  EXPORT_COLUMNS,
  ExportInventoryQuerySchema,
  ExportPaymentsQuerySchema,
  ExportSubscribersQuerySchema,
  ListAnnouncementsQuerySchema,
  ListAuditQuerySchema,
  ListPaymentsQuerySchema,
  SettingsUpdateSchema,
} from '@bookz/schemas';
import { http } from 'msw';
import { actorName, recordAudit } from '../audit';
import {
  apiError,
  found,
  handle,
  json,
  matches,
  noContent,
  page,
  readBody,
  readQuery,
  requireRole,
} from '../respond';
import { istDate, photoUrl, type DemoStore } from '../store';
import {
  copy,
  dashboard,
  findSubscriber,
  payment,
  paymentDetail,
  subscriberSummary,
} from '../views';

const API = '*/v1/admin';
const SA = ['SUPER_ADMIN'] as const;

/** Audit entries Staff may not see the money in (PRODUCT.md §2, TODO(BKZ-11) in audit.ts). */
const MONEY_ENTITIES = new Set(['PAYMENT', 'SUBSCRIPTION']);

function paymentsMatching(
  db: DemoStore,
  q: {
    status?: string;
    kind?: string;
    subscriberId?: string;
    q?: string;
    from?: string;
    to?: string;
  },
) {
  return db.payments
    .filter((p) => !q.status || p.status === q.status)
    .filter((p) => !q.kind || p.kind === q.kind)
    .filter((p) => !q.subscriberId || p.subscriberId === q.subscriberId)
    .filter((p) => matches(q.q, findSubscriber(db, p.subscriberId)?.name, p.gatewayPaymentId))
    .filter((p) => !q.from || istDate(new Date(p.createdAt)) >= q.from)
    .filter((p) => !q.to || istDate(new Date(p.createdAt)) <= q.to)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function csv(rows: (string | number | null)[][]): Response {
  const cell = (value: string | number | null) => {
    const text = value === null ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return new Response(`${rows.map((row) => row.map(cell).join(',')).join('\n')}\n`, {
    headers: { 'content-type': 'text/csv; charset=utf-8' },
  });
}

function bannerLive(startsAt: string, endsAt: string): boolean {
  const now = Date.now();
  return Date.parse(startsAt) <= now && now < Date.parse(endsAt);
}

export const adminHandlers = [
  http.get(
    `${API}/dashboard`,
    handle(({ request, db }) => {
      const role = requireRole(request, ADMIN_ROLES);
      return json(dashboard(db, role === 'SUPER_ADMIN'));
    }),
  ),

  /* Payments (Super Admin only, read-only) ------------------------------------------------- */
  http.get(
    `${API}/payments`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      const q = readQuery(request, ListPaymentsQuerySchema);
      return json(
        page(
          paymentsMatching(db, q).map((p) => payment(db, p)),
          q,
        ),
      );
    }),
  ),

  http.get(
    `${API}/payments/:paymentId`,
    handle<{ paymentId: string }>(({ request, params, db }) => {
      requireRole(request, SA);
      return json(
        paymentDetail(
          db,
          found(
            db.payments.find((p) => p.id === params.paymentId),
            'payment',
          ),
        ),
      );
    }),
  ),

  /* Announcements -------------------------------------------------------------------------- */
  http.get(
    `${API}/announcements`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      const q = readQuery(request, ListAnnouncementsQuerySchema);
      const items = db.announcements
        .filter((a) => !q.audience || a.audience === q.audience)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return json(page(items, q));
    }),
  ),

  http.post(
    `${API}/announcements`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, AnnouncementCreateSchema);
      const recipient = body.recipientUserId
        ? (db.subscribers.find((s) => s.id === body.recipientUserId) ??
          db.agents.find((a) => a.id === body.recipientUserId))
        : undefined;
      if (body.recipientUserId && !recipient) return apiError(404, 'NOT_FOUND', 'No such person.');
      const subscribers = db.subscribers.filter((s) => s.status === 'APPROVED').length;
      const agents = db.agents.filter((a) => a.active).length;
      const recipientCount = {
        ALL_SUBSCRIBERS: subscribers,
        ALL_AGENTS: agents,
        EVERYONE: subscribers + agents,
        ONE_USER: 1,
      }[body.audience];
      const record = {
        id: db.rng.string.uuid(),
        title: body.title,
        body: body.body,
        audience: body.audience,
        recipient: recipient ? { id: recipient.id, name: recipient.name } : null,
        recipientCount,
        readCount: 0,
        createdAt: new Date().toISOString(),
        createdByName: actorName(db, request),
      };
      db.announcements.unshift(record);
      recordAudit(db, request, {
        action: 'announcement.create',
        entityType: 'ANNOUNCEMENT',
        entityId: record.id,
        summary: `Sent “${record.title}” to ${recipientCount} ${recipientCount === 1 ? 'person' : 'people'}`,
      });
      return json(record, 201);
    }),
  ),

  /* Ad banner ------------------------------------------------------------------------------ */
  http.get(
    `${API}/ad-banner`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      const banner = db.adBanner
        ? { ...db.adBanner, live: bannerLive(db.adBanner.startsAt, db.adBanner.endsAt) }
        : null;
      return json({ banner });
    }),
  ),

  http.put(
    `${API}/ad-banner`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, AdBannerInputSchema);
      const kept =
        db.adBanner?.imageKey === body.imageKey
          ? db.adBanner.imageUrl
          : photoUrl(body.altText, '#1f3d33');
      db.adBanner = {
        id: db.adBanner?.id ?? db.rng.string.uuid(),
        imageKey: body.imageKey,
        imageUrl: kept,
        altText: body.altText,
        linkUrl: body.linkUrl,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        live: bannerLive(body.startsAt, body.endsAt),
        updatedAt: new Date().toISOString(),
        updatedByName: actorName(db, request),
      };
      recordAudit(db, request, {
        action: 'ad_banner.save',
        entityType: 'AD_BANNER',
        entityId: db.adBanner.id,
        summary: `Set the ad banner: ${body.altText}`,
      });
      return json(db.adBanner);
    }),
  ),

  http.delete(
    `${API}/ad-banner`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      if (db.adBanner) {
        recordAudit(db, request, {
          action: 'ad_banner.delete',
          entityType: 'AD_BANNER',
          entityId: db.adBanner.id,
          summary: 'Removed the ad banner',
        });
      }
      db.adBanner = null;
      return noContent();
    }),
  ),

  /* Exports (CSV) -------------------------------------------------------------------------- */
  http.get(
    `${API}/exports/subscribers.csv`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ExportSubscribersQuerySchema);
      const rows = db.subscribers
        .filter((s) => matches(q.q, s.name, s.phone, s.email))
        .filter((s) => !q.status || s.status === q.status)
        .filter((s) => !q.subscriptionStatus || s.subscription?.status === q.subscriptionStatus)
        .filter((s) => !q.planId || s.subscription?.planId === q.planId)
        .map((s) => subscriberSummary(db, s))
        .map((s) => [
          s.id,
          s.name,
          s.phone,
          s.email,
          s.status,
          s.city,
          s.planName,
          s.subscriptionStatus,
          s.joinedAt,
        ]);
      return csv([[...EXPORT_COLUMNS.subscribers], ...rows]);
    }),
  ),

  http.get(
    `${API}/exports/inventory.csv`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ExportInventoryQuerySchema);
      const rows = db.copies
        .filter((c) => matches(q.q, c.code, db.titles.find((t) => t.id === c.titleId)?.name))
        .filter((c) => !q.titleId || c.titleId === q.titleId)
        .filter((c) => !q.status || c.status === q.status)
        .filter((c) => !q.condition || c.condition === q.condition)
        .map((c) => copy(db, c))
        .map((c) => [
          c.code,
          c.title.name,
          c.status,
          c.condition,
          c.acquiredOn,
          c.currentBatch?.reference ?? null,
        ]);
      return csv([[...EXPORT_COLUMNS.inventory], ...rows]);
    }),
  ),

  http.get(
    `${API}/exports/payments.csv`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      const q = readQuery(request, ExportPaymentsQuerySchema);
      const rows = paymentsMatching(db, q)
        .map((p) => payment(db, p))
        .map((p) => [
          p.id,
          p.subscriber.name,
          p.kind,
          p.status,
          p.amountPaise,
          p.refundedPaise,
          p.method,
          p.gatewayPaymentId,
          p.paidAt,
        ]);
      return csv([[...EXPORT_COLUMNS.payments], ...rows]);
    }),
  ),

  /* Settings ------------------------------------------------------------------------------- */
  http.get(
    `${API}/settings`,
    handle(({ request, db }) => {
      requireRole(request, SA);
      return json(db.settings);
    }),
  ),

  http.put(
    `${API}/settings`,
    handle(async ({ request, db }) => {
      requireRole(request, SA);
      const body = await readBody(request, SettingsUpdateSchema);
      db.settings = {
        support: body.support,
        slotTemplates: body.slotTemplates.map((t) => ({ ...t, id: t.id ?? db.rng.string.uuid() })),
        failureReasons: body.failureReasons,
        updatedAt: new Date().toISOString(),
        updatedByName: actorName(db, request),
      };
      recordAudit(db, request, {
        action: 'settings.update',
        entityType: 'SETTINGS',
        entityId: db.staff[0]!.id,
        summary: 'Updated settings',
      });
      return json(db.settings);
    }),
  ),

  /* Audit log ------------------------------------------------------------------------------ */
  http.get(
    `${API}/audit-log`,
    handle(({ request, db }) => {
      const role = requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListAuditQuerySchema);
      const items = db.audit
        .filter((e) => !q.actorId || e.actor?.id === q.actorId)
        .filter((e) => !q.entityType || e.entityType === q.entityType)
        .filter((e) => !q.entityId || e.entityId === q.entityId)
        .filter((e) => !q.from || istDate(new Date(e.at)) >= q.from)
        .filter((e) => !q.to || istDate(new Date(e.at)) <= q.to)
        // Staff never sees payment amounts: the snapshots are left out, not just hidden.
        .map((e) =>
          role === 'STAFF' && MONEY_ENTITIES.has(e.entityType)
            ? { ...e, before: null, after: null }
            : e,
        );
      return json(page(items, q));
    }),
  ),
];
