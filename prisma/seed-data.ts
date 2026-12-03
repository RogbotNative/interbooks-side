/**
 * The rows the seed writes, built from the same seeded demo world the admin's mock mode serves
 * (`buildDemoStore` in @bookz/api-client/mocks). Local data and mock mode then show the same
 * titles, copies, plans and people.
 *
 * Pure: no database here, so tests can check every row (seed.ts does the writing).
 *
 * Left out on purpose: batches, delivery tasks and payments. Those only come from real flows
 * (allocation, deliveries, the payment webhook), so copies a demo batch holds are seeded AVAILABLE.
 * Password hashes stay null until BKZ-10 sets real sign-in.
 */
import { buildDemoStore } from '@bookz/api-client/mocks';
import type { Prisma } from './generated/client/client.ts';

/** What GET /v1/app-version answers until the first release (BKZ-40). */
export const SEED_APP_VERSION = '1.0.0';
// TODO(BKZ-41): the real download page once the website exists.
export const SEED_DOWNLOAD_URL = 'https://interbooks.test/download';

export interface SeedRows {
  users: Prisma.UserCreateManyInput[];
  subscriberProfiles: Prisma.SubscriberProfileCreateManyInput[];
  addresses: Prisma.AddressCreateManyInput[];
  consents: Prisma.ConsentCreateManyInput[];
  plans: Prisma.PlanCreateManyInput[];
  subscriptions: Prisma.SubscriptionCreateManyInput[];
  categories: Prisma.CategoryCreateManyInput[];
  tags: Prisma.TagCreateManyInput[];
  titles: Prisma.TitleCreateManyInput[];
  titleCategories: Prisma.TitleCategoryCreateManyInput[];
  titleTags: Prisma.TitleTagCreateManyInput[];
  titleImages: Prisma.TitleImageCreateManyInput[];
  copies: Prisma.CopyCreateManyInput[];
  slotTemplates: Prisma.SlotTemplateCreateManyInput[];
  failureReasons: Prisma.FailureReasonCreateManyInput[];
  settings: Prisma.SettingCreateManyInput[];
  appVersions: Prisma.AppVersionCreateManyInput[];
  adBanners: Prisma.AdBannerCreateManyInput[];
}

/** A calendar day (`2026-11-30`) as a DATE column value. */
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const instant = (value: string) => new Date(value);

/** Copy statuses that need a batch, which the seed doesn't create. */
const HELD_BY_A_BATCH = new Set(['RESERVED', 'OUT_WITH_SUBSCRIBER', 'IN_INSPECTION']);

export function buildSeedRows(now: Date = new Date()): SeedRows {
  const demo = buildDemoStore(now);
  const superAdmin = demo.staff.find((s) => s.role === 'SUPER_ADMIN' && s.active)!;

  const users: Prisma.UserCreateManyInput[] = [
    ...demo.staff.map((s) => ({
      id: s.id,
      role: s.role,
      name: s.name,
      email: s.email,
      active: s.active,
      createdAt: instant(s.createdAt),
    })),
    ...demo.agents.map((a) => ({
      id: a.id,
      role: 'AGENT' as const,
      name: a.name,
      email: a.email,
      phone: a.phone,
      active: a.active,
      createdAt: instant(a.createdAt),
    })),
    ...demo.subscribers.map((s) => ({
      id: s.id,
      role: 'SUBSCRIBER' as const,
      name: s.name,
      email: s.email,
      phone: s.phone,
      createdAt: instant(s.joinedAt),
    })),
  ];

  const subscriberProfiles: Prisma.SubscriberProfileCreateManyInput[] = demo.subscribers.map(
    (s) => ({
      userId: s.id,
      status: s.status,
      statusReason: s.statusReason,
      approvedAt: s.approvedAt ? instant(s.approvedAt) : null,
      approvedById: s.approvedAt ? superAdmin.id : null,
      assignedPlanId: s.assignedPlanId,
      deletionRequestedAt: s.deletionRequestedAt ? instant(s.deletionRequestedAt) : null,
      deletedAt:
        s.status === 'DELETED' && s.deletionRequestedAt ? instant(s.deletionRequestedAt) : null,
      createdAt: instant(s.joinedAt),
    }),
  );

  const addresses: Prisma.AddressCreateManyInput[] = demo.subscribers.flatMap((s) =>
    s.address
      ? [
          {
            subscriberId: s.id,
            line1: s.address.line1,
            line2: s.address.line2,
            landmark: s.address.landmark,
            city: s.address.city,
            state: s.address.state,
            pincode: s.address.pincode,
          },
        ]
      : [],
  );

  const consents: Prisma.ConsentCreateManyInput[] = demo.subscribers.flatMap((s) =>
    s.consents.map((c) => ({
      subscriberId: s.id,
      kind: c.kind,
      version: c.version,
      acceptedAt: instant(c.acceptedAt),
    })),
  );

  const plans: Prisma.PlanCreateManyInput[] = demo.plans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    booksPerBatch: p.booksPerBatch,
    monthlyFeePaise: p.monthlyFeePaise,
    depositPaise: p.depositPaise,
    active: p.active,
    createdAt: instant(p.createdAt),
  }));

  const subscriptions: Prisma.SubscriptionCreateManyInput[] = demo.subscribers.flatMap((s) =>
    s.subscription
      ? [
          {
            id: s.subscription.id,
            subscriberId: s.id,
            planId: s.subscription.planId,
            status: s.subscription.status,
            currentPeriodStart: s.subscription.currentPeriodStart
              ? day(s.subscription.currentPeriodStart)
              : null,
            currentPeriodEnd: s.subscription.currentPeriodEnd
              ? day(s.subscription.currentPeriodEnd)
              : null,
            cancelAt: s.subscription.cancelAt ? day(s.subscription.cancelAt) : null,
          },
        ]
      : [],
  );

  const titles: Prisma.TitleCreateManyInput[] = demo.titles.map((t) => ({
    id: t.id,
    name: t.name,
    subtitle: t.subtitle,
    authors: t.authors,
    publisher: t.publisher,
    isbn13: t.isbn13,
    edition: t.edition,
    publishedYear: t.publishedYear,
    pageCount: t.pageCount,
    description: t.description,
    status: t.status,
    createdAt: instant(t.createdAt),
  }));

  const copies: Prisma.CopyCreateManyInput[] = demo.copies.map((c) => ({
    id: c.id,
    code: c.code,
    titleId: c.titleId,
    status: HELD_BY_A_BATCH.has(c.status) ? 'AVAILABLE' : c.status,
    condition: c.condition,
    acquiredOn: day(c.acquiredOn),
    notes: c.notes,
  }));

  return {
    users,
    subscriberProfiles,
    addresses,
    consents,
    plans,
    subscriptions,
    categories: demo.categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
    tags: demo.tags.map((t) => ({ id: t.id, name: t.name })),
    titles,
    titleCategories: demo.titles.flatMap((t) =>
      t.categoryIds.map((categoryId) => ({ titleId: t.id, categoryId })),
    ),
    titleTags: demo.titles.flatMap((t) => t.tagIds.map((tagId) => ({ titleId: t.id, tagId }))),
    titleImages: demo.titles.flatMap((t) =>
      t.images.map((image, position) => ({
        titleId: t.id,
        fileKey: image.fileKey,
        alt: image.alt,
        position,
      })),
    ),
    copies,
    slotTemplates: demo.settings.slotTemplates.map((s) => ({
      id: s.id,
      weekday: s.weekday,
      startTime: s.startTime,
      endTime: s.endTime,
      capacity: s.capacity,
    })),
    failureReasons: demo.settings.failureReasons.map((r, position) => ({
      code: r.code,
      label: r.label,
      active: r.active,
      position,
    })),
    settings: [
      {
        key: 'support',
        value: {
          phone: demo.settings.support.phone,
          email: demo.settings.support.email,
          whatsapp: demo.settings.support.whatsapp,
          hours: demo.settings.support.hours,
        },
        updatedById: superAdmin.id,
      },
    ],
    appVersions: (['ANDROID', 'IOS'] as const).map((platform) => ({
      platform,
      latest: SEED_APP_VERSION,
      minimumSupported: SEED_APP_VERSION,
      downloadUrl: SEED_DOWNLOAD_URL,
    })),
    adBanners: demo.adBanner
      ? [
          {
            id: demo.adBanner.id,
            imageKey: demo.adBanner.imageKey,
            altText: demo.adBanner.altText,
            linkUrl: demo.adBanner.linkUrl,
            startsAt: instant(demo.adBanner.startsAt),
            endsAt: instant(demo.adBanner.endsAt),
            updatedById: superAdmin.id,
          },
        ]
      : [],
  };
}
