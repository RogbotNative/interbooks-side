/**
 * The demo world behind mock mode: one seeded, consistent, in-memory dataset. Every list and
 * detail handler reads it and every action changes it, so a row and its detail page always agree
 * and an approval or an inspection sticks until the page reloads (or resetDemoStore()).
 *
 * Statuses agree with docs/PRODUCT.md §4: a copy is RESERVED only in a CONFIRMED/DISPATCHED batch,
 * OUT_WITH_SUBSCRIBER only in a DELIVERED/PICKUP_SCHEDULED one, IN_INSPECTION only in a RETURNED
 * one, and no subscriber has more than one batch going out or at home, or more than one coming
 * back (BR-03 swap rule). Money is integer paise; the fees are
 * placeholders until DECISION-10.
 */
import { base, en, en_IN, Faker } from '@faker-js/faker';
import { OUTGOING_BATCH_STATUSES, RETURNING_BATCH_STATUSES } from '@bookz/schemas';
import type {
  AdBanner,
  Address,
  Announcement,
  AuditEntry,
  BatchStatus,
  BucketListStatus,
  CatalogueImport,
  Consent,
  CopyCondition,
  CopyHistoryEntry,
  CopyInspection,
  CopyStatus,
  DeliveryTaskStatus,
  DeliveryTaskType,
  Payment,
  Proof,
  Refund,
  ReplenishmentStatus,
  Role,
  Settings,
  SubscriberStatus,
  SubscriptionStatus,
  TaskFailure,
  TitleStatus,
} from '../../src/generated/model';
import { DEMO_CATEGORIES, DEMO_PUBLISHERS, DEMO_TAGS, DEMO_TITLES } from './catalogue-data';

/* Records ------------------------------------------------------------------------------------- */

export interface CategoryRec {
  id: string;
  name: string;
  slug: string;
}
export interface TagRec {
  id: string;
  name: string;
}
export interface TitleRec {
  id: string;
  name: string;
  subtitle: string | null;
  authors: string[];
  publisher: string;
  isbn13: string | null;
  edition: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  description: string | null;
  status: TitleStatus;
  categoryIds: string[];
  tagIds: string[];
  images: { fileKey: string; url: string; alt: string }[];
  createdAt: string;
  updatedAt: string;
}
export interface CopyRec {
  id: string;
  code: string;
  titleId: string;
  status: CopyStatus;
  condition: CopyCondition;
  acquiredOn: string;
  notes: string | null;
  /** The open batch holding the copy (RESERVED, OUT_WITH_SUBSCRIBER, IN_INSPECTION). */
  batchId: string | null;
  updatedAt: string;
  history: CopyHistoryEntry[];
}
export interface PlanRec {
  id: string;
  name: string;
  description: string | null;
  booksPerBatch: number;
  monthlyFeePaise: number;
  depositPaise: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface SubscriptionRec {
  id: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAt: string | null;
}
export interface SubscriberRec {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: SubscriberStatus;
  address: Address | null;
  consents: Consent[];
  assignedPlanId: string | null;
  subscription: SubscriptionRec | null;
  statusReason: string | null;
  joinedAt: string;
  approvedAt: string | null;
  deletionRequestedAt: string | null;
}
export interface BucketListRec {
  id: string;
  subscriberId: string;
  status: BucketListStatus;
  /** In priority order. */
  titleIds: string[];
  submittedAt: string | null;
  returnNote: string | null;
  updatedAt: string;
}
export interface BatchRec {
  id: string;
  reference: string;
  subscriberId: string;
  bucketListId: string | null;
  status: BatchStatus;
  copyIds: string[];
  createdAt: string;
  deliveredAt: string | null;
  returnedAt: string | null;
  updatedAt: string;
  timeline: { status: BatchStatus; at: string; note: string | null }[];
  cancelReason: string | null;
  inspections: Record<string, CopyInspection>;
}
export interface ReplenishmentRec {
  id: string;
  subscriberId: string;
  batchId: string;
  billingPeriodStart: string;
  slotId: string;
  status: ReplenishmentStatus;
  taskId: string | null;
  requestedAt: string;
}
export interface AgentRec {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  active: boolean;
  createdAt: string;
}
export interface SlotRec {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
}
export interface TaskRec {
  id: string;
  type: DeliveryTaskType;
  status: DeliveryTaskStatus;
  subscriberId: string;
  slotId: string;
  agentId: string;
  deliveryBatchId: string | null;
  pickupBatchId: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failure: TaskFailure | null;
  updatedAt: string;
  proofs: Proof[];
  checklist: { copyId: string; collected: boolean }[];
}
export interface PaymentRec extends Omit<Payment, 'subscriber'> {
  subscriberId: string;
  refunds: Refund[];
}
export interface StaffRec {
  id: string;
  name: string;
  email: string;
  role: Extract<Role, 'SUPER_ADMIN' | 'STAFF'>;
  active: boolean;
  lastSignInAt: string | null;
  createdAt: string;
}

export interface DemoStore {
  /** The moment the store was built; "today" for the demo is this day in IST. */
  now: Date;
  today: string;
  rng: Faker;
  nextCopyNumber: number;
  nextBatchNumber: number;
  categories: CategoryRec[];
  tags: TagRec[];
  titles: TitleRec[];
  copies: CopyRec[];
  plans: PlanRec[];
  subscribers: SubscriberRec[];
  bucketLists: BucketListRec[];
  batches: BatchRec[];
  replenishments: ReplenishmentRec[];
  agents: AgentRec[];
  slots: SlotRec[];
  tasks: TaskRec[];
  payments: PaymentRec[];
  announcements: Announcement[];
  adBanner: AdBanner | null;
  staff: StaffRec[];
  settings: Settings;
  audit: AuditEntry[];
  imports: CatalogueImport[];
}

/* Time helpers (dates in IST, instants in UTC) ------------------------------------------------ */

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The IST calendar day of an instant. */
export function istDate(at: Date): string {
  return new Date(at.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** `days` after an IST day (negative for before). */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The UTC instant of `HH:mm` IST on an IST day. */
export function istInstant(day: string, time: string): string {
  return new Date(Date.parse(`${day}T${time}:00.000Z`) - IST_OFFSET_MS).toISOString();
}

/** ISO weekday (1 = Monday … 7 = Sunday) of an IST day. */
export function isoWeekday(day: string): number {
  const weekday = new Date(`${day}T00:00:00.000Z`).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

/* Small builders ------------------------------------------------------------------------------ */

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function copyCode(n: number): string {
  return `BKZ-${String(n).padStart(6, '0')}`;
}

export function batchReference(n: number): string {
  return `B-${String(n).padStart(5, '0')}`;
}

/** A book cover drawn as an SVG data URL: the cover colour carries the design (DECISION-16). */
export function coverUrl(title: string, colour: string): string {
  const words = title.split(' ');
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= 14)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const text = lines
    .slice(0, 4)
    .map(
      (line, i) =>
        `<text x="24" y="${80 + i * 34}" font-family="Georgia,serif" font-size="26" fill="#fffdf9">${escapeXml(line)}</text>`,
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320"><rect width="240" height="320" fill="${colour}"/><rect x="12" y="12" width="216" height="296" fill="none" stroke="#fffdf9" stroke-opacity="0.35"/>${text}<text x="24" y="290" font-family="Arial,sans-serif" font-size="12" letter-spacing="3" fill="#fffdf9" fill-opacity="0.8">BOOKZ</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A neutral placeholder photo (proofs, inspection photos, the banner). */
export function photoUrl(label: string, colour = '#665f55'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><rect width="480" height="320" fill="${colour}"/><text x="240" y="168" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#fffdf9">${escapeXml(label)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** A valid ISBN-13 (978 prefix, real check digit). */
function isbn13(rng: Faker): string {
  const body = `978${rng.string.numeric({ length: 9, allowLeadingZeros: true })}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
}

function indianMobile(rng: Faker): string {
  return `+91${rng.helpers.arrayElement(['6', '7', '8', '9'])}${rng.string.numeric({ length: 9, allowLeadingZeros: true })}`;
}

function razorpayId(rng: Faker, prefix: 'pay' | 'rfnd'): string {
  return `${prefix}_${rng.string.alphanumeric({ length: 14, casing: 'mixed' })}`;
}

const LOCALITIES: readonly { area: string; pincode: string }[] = [
  { area: 'Koramangala', pincode: '560034' },
  { area: 'Indiranagar', pincode: '560038' },
  { area: 'HSR Layout', pincode: '560102' },
  { area: 'Jayanagar', pincode: '560041' },
  { area: 'Whitefield', pincode: '560066' },
  { area: 'Malleshwaram', pincode: '560003' },
  { area: 'JP Nagar', pincode: '560078' },
  { area: 'Hebbal', pincode: '560024' },
  { area: 'Sadashivanagar', pincode: '560080' },
  { area: 'Frazer Town', pincode: '560005' },
  { area: 'Basavanagudi', pincode: '560004' },
  { area: 'Domlur', pincode: '560071' },
];

const ordinal = (n: number) =>
  `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

function address(rng: Faker): Address {
  const place = rng.helpers.arrayElement(LOCALITIES);
  return {
    line1: `${rng.number.int({ min: 1, max: 240 })}, ${ordinal(rng.number.int({ min: 1, max: 12 }))} Cross, ${ordinal(rng.number.int({ min: 1, max: 20 }))} Main`,
    line2: `${place.area}`,
    landmark: rng.datatype.boolean(0.5)
      ? `Near ${rng.helpers.arrayElement(['the park', 'the temple', 'the metro station', 'the bakery', 'the school'])}`
      : null,
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: place.pincode,
  };
}

/* Build ---------------------------------------------------------------------------------------- */

export const DEMO_SEED = 20261130;

/** The demo accounts the admin's dev sign-in uses (apps/admin devAuthAdapter). */
export const DEMO_SUPER_ADMIN_EMAIL = 'admin@interbooks.test';
export const DEMO_STAFF_EMAIL = 'staff@interbooks.test';

const CONDITION_RANK: Record<CopyCondition, number> = { LIKE_NEW: 0, GOOD: 1, FAIR: 2 };

export function buildDemoStore(now: Date = new Date()): DemoStore {
  const rng = new Faker({ locale: [en_IN, en, base] });
  rng.seed(DEMO_SEED);
  const today = istDate(now);
  const id = () => rng.string.uuid();
  const at = (daysAgo: number, time = '11:00') => istInstant(addDays(today, -daysAgo), time);
  const nowIso = now.toISOString();

  /* Staff and agents ------------------------------------------------------------------------ */
  const staff: StaffRec[] = [
    { name: 'Demo Super Admin', email: DEMO_SUPER_ADMIN_EMAIL, role: 'SUPER_ADMIN', active: true },
    { name: 'Demo Staff', email: DEMO_STAFF_EMAIL, role: 'STAFF', active: true },
    {
      name: 'Ananya Iyer',
      email: 'ananya.iyer@interbooks.test',
      role: 'SUPER_ADMIN',
      active: true,
    },
    { name: 'Rahul Verma', email: 'rahul.verma@interbooks.test', role: 'STAFF', active: true },
    { name: 'Sneha Patil', email: 'sneha.patil@interbooks.test', role: 'STAFF', active: true },
    { name: 'Manoj Kumar', email: 'manoj.kumar@interbooks.test', role: 'STAFF', active: false },
  ].map((s, i) => ({
    ...s,
    role: s.role as StaffRec['role'],
    id: id(),
    lastSignInAt: s.active ? at(i % 3, `09:${String(10 + i * 7).padStart(2, '0')}`) : null,
    createdAt: at(120 - i * 5),
  }));
  const staffNames = staff.filter((s) => s.active).map((s) => s.name);
  const someStaff = () => rng.helpers.arrayElement(staffNames);

  const agents: AgentRec[] = [
    'Ravi Shankar',
    'Mohammed Irfan',
    'Suresh Gowda',
    'Lakshmi Devi',
    'Prakash Naidu',
  ].map((name, i) => ({
    id: id(),
    name,
    phone: indianMobile(rng),
    email: i === 0 ? 'ravi.shankar@interbooks.test' : null,
    active: i !== 4,
    createdAt: at(100 - i * 4),
  }));
  const activeAgents = agents.filter((a) => a.active);

  /* Settings and slots ---------------------------------------------------------------------- */
  const windows = [
    { startTime: '10:00', endTime: '13:00', capacity: 8 },
    { startTime: '14:00', endTime: '17:00', capacity: 8 },
    { startTime: '17:00', endTime: '20:00', capacity: 6 },
  ];
  // Monday to Saturday all day, Sunday mornings only, so a demo on any day has a delivery board.
  const slotTemplates = [
    ...[1, 2, 3, 4, 5, 6].flatMap((weekday) => windows.map((w) => ({ id: id(), weekday, ...w }))),
    { id: id(), weekday: 7, ...windows[0]! },
  ];
  const settings: Settings = {
    support: {
      phone: '+918045671234',
      email: 'support@interbooks.test',
      whatsapp: '+919845012345',
      hours: 'Mon–Sat, 10 am – 7 pm',
    },
    slotTemplates,
    failureReasons: [
      { code: 'NOT_HOME', label: 'Customer not at home', active: true },
      { code: 'WRONG_ADDRESS', label: 'Address not found', active: true },
      { code: 'RESCHEDULE_REQUESTED', label: 'Customer asked to reschedule', active: true },
      { code: 'REFUSED', label: 'Customer refused the batch', active: true },
      { code: 'VEHICLE_ISSUE', label: 'Vehicle breakdown', active: false },
      { code: 'OTHER', label: 'Other (see note)', active: true },
    ],
    updatedAt: at(14),
    updatedByName: 'Demo Super Admin',
  };

  const slots: SlotRec[] = [];
  for (let offset = -2; offset <= 7; offset += 1) {
    const date = addDays(today, offset);
    for (const template of slotTemplates.filter((t) => t.weekday === isoWeekday(date))) {
      slots.push({
        id: id(),
        date,
        startTime: template.startTime,
        endTime: template.endTime,
        capacity: template.capacity,
      });
    }
  }
  /**
   * The n-th slot `offset` days from today. If that day has none, the nearest day that does:
   * earlier for past offsets (so history stays in the past), later otherwise.
   */
  const slotOn = (offset: number, n = 0): SlotRec => {
    const step = offset < 0 ? -1 : 1;
    for (let o = offset; o >= -2 && o <= 7; o += step) {
      const daySlots = slots.filter((s) => s.date === addDays(today, o));
      if (daySlots.length > 0) return daySlots[n % daySlots.length]!;
    }
    return slots[0]!;
  };
  /** `HH:mm` plus some minutes, as an instant on the slot's day. */
  const during = (slot: SlotRec, minutes: number) => {
    const [h, m] = slot.startTime.split(':').map(Number) as [number, number];
    const total = h * 60 + m + minutes;
    return istInstant(
      slot.date,
      `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
    );
  };

  /* Catalogue ------------------------------------------------------------------------------- */
  const categories: CategoryRec[] = DEMO_CATEGORIES.map((name) => ({
    id: id(),
    name,
    slug: slugify(name),
  }));
  const tags: TagRec[] = DEMO_TAGS.map((name) => ({ id: id(), name }));

  const titles: TitleRec[] = DEMO_TITLES.map((seed, i) => {
    const publisher = DEMO_PUBLISHERS[i % DEMO_PUBLISHERS.length]!;
    const createdAt = at(200 - i * 3, '10:30');
    const fileKey = `media/titles/${slugify(seed.name)}/cover.svg`;
    return {
      id: id(),
      name: seed.name,
      subtitle: seed.subtitle ?? null,
      authors: seed.authors,
      publisher,
      isbn13: i % 9 === 8 ? null : isbn13(rng),
      edition: i % 4 === 0 ? 'First edition' : null,
      publishedYear: seed.year,
      pageCount: seed.pages,
      description: `${seed.subtitle ? `${seed.subtitle}. ` : ''}A ${seed.pages}-page large-format hardcover from ${publisher}, ${seed.year}.`,
      // Two archived titles: hidden from subscribers, none of their copies out.
      status: i === 38 || i === 46 ? 'ARCHIVED' : 'ACTIVE',
      categoryIds: seed.categories.map((c) => categories[c]!.id),
      tagIds: rng.helpers.arrayElements(tags, { min: 1, max: 3 }).map((t) => t.id),
      images: [{ fileKey, url: coverUrl(seed.name, seed.colour), alt: `Cover of ${seed.name}` }],
      createdAt,
      updatedAt: createdAt,
    };
  });

  // 200 copies: 4 per title on average (some 3, some 5).
  const copies: CopyRec[] = [];
  let nextCopyNumber = 1;
  titles.forEach((title, i) => {
    const count = 4 + (i % 5 === 0 ? 1 : 0) - (i % 5 === 1 ? 1 : 0);
    for (let c = 0; c < count; c += 1) {
      const acquiredDaysAgo = 200 - i * 3 - c;
      const acquiredOn = addDays(today, -acquiredDaysAgo);
      const addedAt = at(acquiredDaysAgo, '12:00');
      copies.push({
        id: id(),
        code: copyCode(nextCopyNumber++),
        titleId: title.id,
        status: 'AVAILABLE',
        condition: rng.helpers.weightedArrayElement([
          { weight: 45, value: 'LIKE_NEW' as const },
          { weight: 40, value: 'GOOD' as const },
          { weight: 15, value: 'FAIR' as const },
        ]),
        acquiredOn,
        notes: null,
        batchId: null,
        updatedAt: addedAt,
        history: [
          {
            at: addedAt,
            from: null,
            to: 'AVAILABLE',
            note: 'Added to stock',
            actorName: someStaff(),
          },
        ],
      });
    }
  });

  const setCopyStatus = (
    copy: CopyRec,
    to: CopyStatus,
    when: string,
    note: string | null,
    actor: string | null,
  ) => {
    copy.history.push({ at: when, from: copy.status, to, note, actorName: actor });
    copy.status = to;
    copy.updatedAt = when;
  };

  // A few copies were damaged or retired before the demo period.
  for (const [n, status, note] of [
    [7, 'DAMAGED', 'Spine cracked; sent for repair'],
    [33, 'DAMAGED', 'Water marks on the last pages'],
    [91, 'DAMAGED', 'Dust jacket torn'],
    [120, 'RETIRED', 'Missing at return (B-00003)'],
    [151, 'RETIRED', 'Binding beyond repair'],
  ] as const) {
    const copy = copies[n]!;
    setCopyStatus(copy, status, at(40 - n / 10), note, someStaff());
  }

  /* Plans ----------------------------------------------------------------------------------- */
  // Fees and deposits are placeholders until DECISION-10 / DECISION-07.
  const plans: PlanRec[] = [
    {
      name: 'Reader',
      description: 'Six books a month, swapped once a month.',
      booksPerBatch: 6,
      monthlyFeePaise: 149_900,
      depositPaise: 200_000,
      active: true,
    },
    {
      name: 'Collector',
      description: 'Eight books a month, swapped once a month.',
      booksPerBatch: 8,
      monthlyFeePaise: 219_900,
      depositPaise: 300_000,
      active: true,
    },
    {
      name: 'Connoisseur',
      description: 'Ten books a month, swapped once a month.',
      booksPerBatch: 10,
      monthlyFeePaise: 299_900,
      depositPaise: 0,
      active: true,
    },
    {
      name: 'Founding Members',
      description: 'Launch offer, no longer sold.',
      booksPerBatch: 6,
      monthlyFeePaise: 99_900,
      depositPaise: 0,
      active: false,
    },
  ].map((p, i) => ({ ...p, id: id(), createdAt: at(150 - i * 10), updatedAt: at(60 - i * 10) }));
  const activePlans = plans.filter((p) => p.active);

  /* Subscribers ----------------------------------------------------------------------------- */
  const statusPlan: SubscriberStatus[] = [
    ...Array<SubscriberStatus>(6).fill('PENDING_APPROVAL'),
    ...Array<SubscriberStatus>(2).fill('REJECTED'),
    ...Array<SubscriberStatus>(3).fill('SUSPENDED'),
    ...Array<SubscriberStatus>(2).fill('DELETION_REQUESTED'),
    'DELETED',
    ...Array<SubscriberStatus>(26).fill('APPROVED'),
  ];
  const subscribers: SubscriberRec[] = statusPlan.map((status, i) => {
    const firstName = rng.person.firstName();
    const lastName = rng.person.lastName();
    const joinedDaysAgo = status === 'PENDING_APPROVAL' ? i + 1 : 20 + ((i * 7) % 150);
    const joinedAt = at(joinedDaysAgo, '18:30');
    const deleted = status === 'DELETED';
    const record: SubscriberRec = {
      id: id(),
      name: deleted ? 'Deleted subscriber' : `${firstName} ${lastName}`,
      phone: deleted ? null : indianMobile(rng),
      email:
        deleted || i % 6 === 5
          ? null
          : rng.internet.email({ firstName, lastName, provider: 'example.in' }).toLowerCase(),
      status,
      address: deleted ? null : address(rng),
      consents: deleted
        ? []
        : [
            { kind: 'TERMS', version: '2026-11', acceptedAt: joinedAt },
            { kind: 'PRIVACY', version: '2026-11', acceptedAt: joinedAt },
          ],
      assignedPlanId: status === 'PENDING_APPROVAL' && i % 2 === 0 ? activePlans[i % 3]!.id : null,
      subscription: null,
      statusReason:
        status === 'REJECTED'
          ? 'Address is outside our delivery area'
          : status === 'SUSPENDED'
            ? rng.helpers.arrayElement([
                'Repeated failed payments',
                'Books returned damaged twice',
                'Requested a pause',
              ])
            : null,
      joinedAt,
      approvedAt: ['APPROVED', 'SUSPENDED', 'DELETION_REQUESTED', 'DELETED'].includes(status)
        ? at(joinedDaysAgo - 1, '12:00')
        : null,
      deletionRequestedAt: status === 'DELETION_REQUESTED' || deleted ? at(3 + i, '09:00') : null,
    };
    return record;
  });

  // Subscriptions: approved subscribers mostly ACTIVE, with a few in every other state.
  const subscriptionPlan: SubscriptionStatus[] = [
    'CREATED',
    'PAST_DUE',
    'PAST_DUE',
    'CANCEL_SCHEDULED',
    ...Array<SubscriptionStatus>(22).fill('ACTIVE'),
  ];
  const approved = subscribers.filter((s) => s.status === 'APPROVED');
  approved.forEach((s, i) => {
    const status = subscriptionPlan[i]!;
    const plan = activePlans[i % activePlans.length]!;
    const start = status === 'CREATED' ? null : addDays(today, -((i * 5) % 28));
    s.subscription = {
      id: id(),
      planId: plan.id,
      status,
      currentPeriodStart: start,
      currentPeriodEnd: start ? addDays(start, 29) : null,
      cancelAt: status === 'CANCEL_SCHEDULED' && start ? addDays(start, 29) : null,
    };
  });
  subscribers
    .filter((s) => s.status === 'SUSPENDED' || s.status === 'DELETION_REQUESTED')
    .forEach((s, i) => {
      const plan = activePlans[i % activePlans.length]!;
      const start = addDays(today, -(10 + i * 3));
      s.subscription = {
        id: id(),
        planId: plan.id,
        status: s.status === 'DELETION_REQUESTED' ? 'CANCELLED' : i === 0 ? 'HALTED' : 'ACTIVE',
        currentPeriodStart: start,
        currentPeriodEnd: addDays(start, 29),
        cancelAt: null,
      };
    });

  /* Bucket lists, batches, tasks and replenishments ---------------------------------------- */
  const bucketLists: BucketListRec[] = [];
  const batches: BatchRec[] = [];
  const replenishments: ReplenishmentRec[] = [];
  const tasks: TaskRec[] = [];
  let nextBatchNumber = 1;
  const activeTitleIds = titles.filter((t) => t.status === 'ACTIVE').map((t) => t.id);
  const planOf = (s: SubscriberRec) => plans.find((p) => p.id === s.subscription?.planId)!;
  let agentTurn = 0;
  const nextAgent = () => activeAgents[agentTurn++ % activeAgents.length]!;

  const pickCopies = (titleIds: string[], n: number): CopyRec[] => {
    const picked: CopyRec[] = [];
    for (const titleId of titleIds) {
      if (picked.length >= n) break;
      const copy = copies
        .filter((c) => c.titleId === titleId && c.status === 'AVAILABLE')
        .sort((a, b) => CONDITION_RANK[a.condition] - CONDITION_RANK[b.condition])[0];
      if (copy) picked.push(copy);
    }
    return picked;
  };

  const makeBatch = (
    s: SubscriberRec,
    list: BucketListRec | null,
    titleIds: string[],
    flow: BatchStatus[],
    startDaysAgo: number,
    /** Exact instants for each step of `flow`, when the scenario needs them. */
    times: string[] = [],
  ): BatchRec => {
    const plan = planOf(s);
    const chosen = pickCopies(titleIds, plan.booksPerBatch);
    const batch: BatchRec = {
      id: id(),
      reference: batchReference(nextBatchNumber++),
      subscriberId: s.id,
      bucketListId: list?.id ?? null,
      status: 'CONFIRMED',
      copyIds: chosen.map((c) => c.id),
      createdAt: at(startDaysAgo, '10:00'),
      deliveredAt: null,
      returnedAt: null,
      updatedAt: at(startDaysAgo, '10:00'),
      timeline: [{ status: 'CONFIRMED', at: at(startDaysAgo, '10:00'), note: null }],
      cancelReason: null,
      inspections: {},
    };
    const actor = someStaff();
    chosen.forEach((c) => {
      setCopyStatus(c, 'RESERVED', batch.createdAt, `Allocated to ${batch.reference}`, actor);
      c.batchId = batch.id;
    });
    // Walk the batch through `flow`, moving its copies the way PRODUCT.md §4.1 says.
    flow.forEach((status, step) => {
      const when =
        times[step] ??
        at(Math.max(startDaysAgo - (step + 1) * 2, 0), step % 2 === 0 ? '12:30' : '16:45');
      batch.status = status;
      batch.updatedAt = when;
      batch.timeline.push({ status, at: when, note: null });
      if (status === 'DELIVERED') {
        batch.deliveredAt = when;
        chosen.forEach((c) =>
          setCopyStatus(c, 'OUT_WITH_SUBSCRIBER', when, `Delivered in ${batch.reference}`, null),
        );
      }
      if (status === 'RETURNED') {
        batch.returnedAt = when;
        chosen.forEach((c) =>
          setCopyStatus(c, 'IN_INSPECTION', when, `Collected from ${s.name}`, null),
        );
      }
    });
    batches.push(batch);
    return batch;
  };

  const inspect = (
    batch: BatchRec,
    copy: CopyRec,
    outcome: CopyInspection['outcome'],
    when: string,
    note: string | null,
  ) => {
    const by = someStaff();
    batch.inspections[copy.id] = {
      outcome,
      note,
      photoUrl: outcome === 'GOOD' ? null : photoUrl(`${copy.code} · ${outcome.toLowerCase()}`),
      inspectedAt: when,
      inspectedByName: by,
    };
    const to: CopyStatus =
      outcome === 'GOOD' ? 'AVAILABLE' : outcome === 'DAMAGED' ? 'DAMAGED' : 'RETIRED';
    setCopyStatus(copy, to, when, note ?? 'Inspected: good', by);
    copy.batchId = null;
  };

  const closeHistorical = (s: SubscriberRec, startDaysAgo: number) => {
    const titleIds = rng.helpers.shuffle([...activeTitleIds]);
    const batch = makeBatch(
      s,
      null,
      titleIds,
      ['DISPATCHED', 'DELIVERED', 'PICKUP_SCHEDULED', 'RETURNED'],
      startDaysAgo,
    );
    const returnedAt = batch.returnedAt ?? at(startDaysAgo - 8);
    batch.copyIds.forEach((copyId, i) => {
      const copy = copies.find((c) => c.id === copyId)!;
      inspect(
        batch,
        copy,
        i === 2 && startDaysAgo > 60 ? 'DAMAGED' : 'GOOD',
        returnedAt,
        i === 2 && startDaysAgo > 60 ? 'Corner bumped, cover creased' : null,
      );
    });
    batch.status = 'CLOSED';
    batch.timeline.push({ status: 'CLOSED', at: returnedAt, note: 'Every copy inspected' });
    batch.updatedAt = returnedAt;
  };

  const makeList = (
    s: SubscriberRec,
    status: BucketListStatus,
    size: number,
    submittedDaysAgo: number | null,
  ): BucketListRec => {
    const list: BucketListRec = {
      id: id(),
      subscriberId: s.id,
      status,
      titleIds: rng.helpers.shuffle([...activeTitleIds]).slice(0, size),
      submittedAt: submittedDaysAgo === null ? null : at(submittedDaysAgo, '20:15'),
      returnNote: null,
      updatedAt: at(submittedDaysAgo ?? 6, '20:15'),
    };
    bucketLists.push(list);
    return list;
  };

  const addTask = (
    task: Omit<
      TaskRec,
      'id' | 'updatedAt' | 'proofs' | 'checklist' | 'startedAt' | 'completedAt' | 'failure'
    > &
      Partial<TaskRec>,
  ): TaskRec => {
    const record: TaskRec = {
      id: id(),
      startedAt: null,
      completedAt: null,
      failure: null,
      proofs: [],
      checklist: [],
      updatedAt: nowIso,
      ...task,
    };
    tasks.push(record);
    return record;
  };

  // Only subscribers whose subscription is in good standing get batches (BR-06).
  const withBooks = approved.filter(
    (s) =>
      s.subscription && ['ACTIVE', 'PAST_DUE', 'CANCEL_SCHEDULED'].includes(s.subscription.status),
  );
  const scenarios = [
    'CONFIRMED',
    'CONFIRMED',
    'FAILED_DELIVERY',
    'DISPATCHED_STARTED',
    'DISPATCHED',
    'DELIVERED_TODAY',
    'DELIVERED_TODAY',
    'DELIVERED',
    'DELIVERED',
    'DELIVERED',
    'PICKUP_REQUESTED',
    'PICKUP_REQUESTED',
    'PICKUP_SCHEDULED',
    'PICKUP_SCHEDULED',
    'RETURNED',
    'RETURNED_PARTLY_INSPECTED',
    'QUEUED',
    'QUEUED',
    'QUEUED',
    'QUEUED',
    'RETURNED_LIST',
    'DRAFT',
    'DRAFT',
    'DRAFT',
  ] as const;

  withBooks.forEach((s, i) => {
    const scenario = scenarios[i] ?? 'DRAFT';
    const plan = planOf(s);
    const size = Math.min(10, plan.booksPerBatch + (i % 3));
    if (i % 3 === 0 && scenario !== 'DRAFT') closeHistorical(s, 70 + i);

    switch (scenario) {
      case 'CONFIRMED': {
        const list = makeList(s, 'SUBMITTED', size, 2 + i);
        const batch = makeBatch(s, list, list.titleIds, [], 1);
        addTask({
          type: 'DELIVERY',
          status: 'ASSIGNED',
          subscriberId: s.id,
          slotId: slotOn(1, i).id,
          agentId: nextAgent().id,
          deliveryBatchId: batch.id,
          pickupBatchId: null,
        });
        break;
      }
      case 'FAILED_DELIVERY': {
        const list = makeList(s, 'SUBMITTED', size, 5);
        const batch = makeBatch(s, list, list.titleIds, ['DISPATCHED'], 3, [
          istInstant(today, '09:30'),
        ]);
        const failedAt = istInstant(today, '11:20');
        batch.status = 'CONFIRMED';
        batch.updatedAt = failedAt;
        batch.timeline.push({
          status: 'CONFIRMED',
          at: failedAt,
          note: 'Delivery failed: customer not at home',
        });
        addTask({
          type: 'DELIVERY',
          status: 'FAILED',
          subscriberId: s.id,
          slotId: slotOn(0, 0).id,
          agentId: nextAgent().id,
          deliveryBatchId: batch.id,
          pickupBatchId: null,
          startedAt: istInstant(today, '10:05'),
          failure: {
            reasonCode: 'NOT_HOME',
            reasonLabel: 'Customer not at home',
            note: 'Gate locked; phone not answered twice.',
            at: failedAt,
          },
          updatedAt: failedAt,
        });
        break;
      }
      case 'DISPATCHED':
      case 'DISPATCHED_STARTED': {
        const list = makeList(s, 'EDITABLE', size, 4);
        const batch = makeBatch(s, list, list.titleIds, ['DISPATCHED'], 2, [
          istInstant(today, '09:30'),
        ]);
        list.titleIds = list.titleIds.slice(batch.copyIds.length);
        addTask({
          type: 'DELIVERY',
          status: 'ASSIGNED',
          subscriberId: s.id,
          slotId: slotOn(0, scenario === 'DISPATCHED' ? 1 : 0).id,
          agentId: nextAgent().id,
          deliveryBatchId: batch.id,
          pickupBatchId: null,
          startedAt: scenario === 'DISPATCHED_STARTED' ? istInstant(today, '10:40') : null,
        });
        break;
      }
      case 'DELIVERED_TODAY':
      case 'DELIVERED': {
        const today_ = scenario === 'DELIVERED_TODAY';
        const list = makeList(s, 'EDITABLE', size, today_ ? 3 : 12 + i);
        const doneAt = istInstant(today, '12:10');
        const batch = makeBatch(
          s,
          list,
          list.titleIds,
          ['DISPATCHED', 'DELIVERED'],
          today_ ? 1 : 10 + i,
          today_ ? [istInstant(today, '09:30'), doneAt] : [],
        );
        list.titleIds = list.titleIds.slice(batch.copyIds.length);
        if (today_) {
          addTask({
            type: 'DELIVERY',
            status: 'COMPLETED',
            subscriberId: s.id,
            slotId: slotOn(0, 0).id,
            agentId: nextAgent().id,
            deliveryBatchId: batch.id,
            pickupBatchId: null,
            startedAt: istInstant(today, '11:30'),
            completedAt: doneAt,
            proofs: [
              {
                id: id(),
                leg: 'DELIVERY',
                photoUrl: photoUrl(`Proof of delivery · ${batch.reference}`, '#1f3d33'),
                receiverName: s.name.split(' ')[0]!,
                recordedAt: doneAt,
              },
            ],
            updatedAt: doneAt,
          });
        }
        break;
      }
      case 'PICKUP_REQUESTED':
      case 'PICKUP_SCHEDULED': {
        const list = makeList(s, 'SUBMITTED', size, 2);
        const batch = makeBatch(
          s,
          list,
          list.titleIds,
          ['DISPATCHED', 'DELIVERED', 'PICKUP_SCHEDULED'],
          24,
          [at(22, '09:30'), at(21, '12:40'), at(2, '21:05')],
        );
        const slot = slotOn(scenario === 'PICKUP_SCHEDULED' ? 0 : 2, i);
        const request: ReplenishmentRec = {
          id: id(),
          subscriberId: s.id,
          batchId: batch.id,
          billingPeriodStart: s.subscription!.currentPeriodStart!,
          slotId: slot.id,
          status: 'REQUESTED',
          taskId: null,
          requestedAt: at(2, '21:05'),
        };
        if (scenario === 'PICKUP_SCHEDULED') {
          // A PICKUP for now. Once staff confirms the next batch (allowed while this one is
          // coming back, BR-03 swap rule), the visit can be a SWAP instead.
          const task = addTask({
            type: 'PICKUP',
            status: 'ASSIGNED',
            subscriberId: s.id,
            slotId: slot.id,
            agentId: nextAgent().id,
            deliveryBatchId: null,
            pickupBatchId: batch.id,
          });
          request.status = 'SCHEDULED';
          request.taskId = task.id;
        }
        replenishments.push(request);
        break;
      }
      case 'RETURNED':
      case 'RETURNED_PARTLY_INSPECTED': {
        const list = makeList(s, 'SUBMITTED', size, 3);
        const pickupSlot = slotOn(-1, scenario === 'RETURNED' ? 0 : 1);
        const returnedAt = during(pickupSlot, 85);
        const batch = makeBatch(
          s,
          list,
          list.titleIds,
          ['DISPATCHED', 'DELIVERED', 'PICKUP_SCHEDULED', 'RETURNED'],
          30,
          [at(28, '09:30'), at(27, '13:15'), at(4, '19:40'), returnedAt],
        );
        const task = addTask({
          type: 'PICKUP',
          status: 'COMPLETED',
          subscriberId: s.id,
          slotId: pickupSlot.id,
          agentId: nextAgent().id,
          deliveryBatchId: null,
          pickupBatchId: batch.id,
          startedAt: during(pickupSlot, 60),
          completedAt: returnedAt,
          proofs: [
            {
              id: id(),
              leg: 'PICKUP',
              photoUrl: photoUrl(`Pickup · ${batch.reference}`, '#3b4a5a'),
              receiverName: s.name.split(' ')[0]!,
              recordedAt: returnedAt,
            },
          ],
          checklist: batch.copyIds.map((copyId) => ({ copyId, collected: true })),
          updatedAt: returnedAt,
        });
        replenishments.push({
          id: id(),
          subscriberId: s.id,
          batchId: batch.id,
          billingPeriodStart: s.subscription!.currentPeriodStart!,
          slotId: task.slotId,
          status: 'COMPLETED',
          taskId: task.id,
          requestedAt: at(4, '19:40'),
        });
        if (scenario === 'RETURNED_PARTLY_INSPECTED') {
          batch.copyIds.slice(0, 3).forEach((copyId, n) => {
            const copy = copies.find((c) => c.id === copyId)!;
            inspect(
              batch,
              copy,
              n === 1 ? 'DAMAGED' : 'GOOD',
              istInstant(today, '10:15'),
              n === 1 ? 'Coffee stain across pages 40–44' : null,
            );
          });
        }
        break;
      }
      case 'QUEUED':
        makeList(s, 'SUBMITTED', size, 1 + (i % 4));
        break;
      case 'RETURNED_LIST': {
        const list = makeList(s, 'RETURNED_TO_SUBSCRIBER', size, 6);
        list.returnNote = 'Two of these titles are archived; please pick replacements.';
        break;
      }
      default:
        makeList(s, 'EDITABLE', 3 + (i % 4), null);
    }
  });

  // One cancelled batch, for the history: its copies went straight back to AVAILABLE.
  {
    const s = withBooks[withBooks.length - 1]!;
    const batch = makeBatch(s, null, rng.helpers.shuffle([...activeTitleIds]), [], 30);
    batch.copyIds.forEach((copyId) => {
      const copy = copies.find((c) => c.id === copyId)!;
      setCopyStatus(copy, 'AVAILABLE', at(29), `${batch.reference} cancelled`, someStaff());
      copy.batchId = null;
    });
    batch.status = 'CANCELLED';
    batch.cancelReason = 'Subscriber asked to change titles before dispatch';
    batch.timeline.push({ status: 'CANCELLED', at: at(29), note: batch.cancelReason });
    batch.updatedAt = at(29);
  }

  /* Payments -------------------------------------------------------------------------------- */
  const payments: PaymentRec[] = [];
  const addPayment = (
    s: SubscriberRec,
    p: Partial<PaymentRec> & Pick<PaymentRec, 'kind' | 'status' | 'amountPaise' | 'createdAt'>,
  ) => {
    const gatewayPaymentId = razorpayId(rng, 'pay');
    payments.push({
      id: id(),
      subscriberId: s.id,
      refundedPaise: 0,
      method: rng.helpers.weightedArrayElement([
        { weight: 70, value: 'UPI' as const },
        { weight: 20, value: 'CARD' as const },
        { weight: 10, value: 'NETBANKING' as const },
      ]),
      gatewayPaymentId,
      gatewayDashboardUrl: `https://dashboard.razorpay.com/app/payments/${gatewayPaymentId}`,
      billingPeriodStart: null,
      failureReason: null,
      paidAt:
        p.status === 'CAPTURED' || p.status === 'REFUNDED' || p.status === 'PARTIALLY_REFUNDED'
          ? p.createdAt
          : null,
      refunds: [],
      ...p,
    });
  };
  subscribers
    .filter((s) => s.subscription)
    .forEach((s, i) => {
      const sub = s.subscription!;
      const plan = plans.find((p) => p.id === sub.planId)!;
      if (sub.status === 'CREATED') {
        addPayment(s, {
          kind: 'SUBSCRIPTION_CHARGE',
          status: 'PENDING',
          amountPaise: plan.monthlyFeePaise + plan.depositPaise,
          createdAt: at(0, '09:40'),
          method: null,
        });
        return;
      }
      const months = 1 + (i % 4);
      const start = sub.currentPeriodStart!;
      for (let m = months - 1; m >= 0; m -= 1) {
        const periodStart = addDays(start, -30 * m);
        const failedNow = m === 0 && sub.status === 'PAST_DUE';
        const when = istInstant(periodStart, '06:00');
        if (m === months - 1 && plan.depositPaise > 0) {
          addPayment(s, {
            kind: 'DEPOSIT',
            status: s.status === 'DELETION_REQUESTED' ? 'REFUNDED' : 'CAPTURED',
            amountPaise: plan.depositPaise,
            createdAt: when,
          });
          const deposit = payments[payments.length - 1]!;
          if (deposit.status === 'REFUNDED') {
            deposit.refundedPaise = deposit.amountPaise;
            deposit.refunds.push({
              id: id(),
              amountPaise: deposit.amountPaise,
              gatewayRefundId: razorpayId(rng, 'rfnd'),
              createdAt: at(2, '14:00'),
            });
          }
        }
        addPayment(s, {
          kind: 'SUBSCRIPTION_CHARGE',
          status: failedNow ? 'FAILED' : 'CAPTURED',
          amountPaise: plan.monthlyFeePaise,
          billingPeriodStart: periodStart,
          failureReason: failedNow ? 'Payment declined by the bank' : null,
          createdAt: when,
        });
      }
    });
  {
    // One partial refund, for a damaged-on-arrival goodwill gesture.
    const charge = payments.find(
      (p) => p.status === 'CAPTURED' && p.kind === 'SUBSCRIPTION_CHARGE',
    )!;
    charge.status = 'PARTIALLY_REFUNDED';
    charge.refundedPaise = 50_000;
    charge.refunds.push({
      id: id(),
      amountPaise: 50_000,
      gatewayRefundId: razorpayId(rng, 'rfnd'),
      createdAt: at(5, '16:20'),
    });
  }

  /* Announcements, banner, imports ---------------------------------------------------------- */
  const sa = staff[0]!;
  const announcements: Announcement[] = [
    {
      title: 'Diwali delivery schedule',
      body: 'No deliveries or pickups on 1 and 2 November. Slots reopen on the 3rd.',
      audience: 'EVERYONE',
      days: 32,
    },
    {
      title: 'New arrivals: textiles and craft',
      body: 'Twelve new titles on weaving, block printing and khadi are in the catalogue now.',
      audience: 'ALL_SUBSCRIBERS',
      days: 12,
    },
    {
      title: 'Carry the new tote bags',
      body: 'Please use the green InterBooks Café totes for every pickup from Monday.',
      audience: 'ALL_AGENTS',
      days: 9,
    },
    {
      title: 'Your swap is confirmed',
      body: 'We will collect your books on Saturday between 10 am and 1 pm.',
      audience: 'ONE_USER',
      days: 2,
    },
    {
      title: 'Monsoon care tips',
      body: 'Keep books away from open windows on rainy days. Thank you for looking after them!',
      audience: 'ALL_SUBSCRIBERS',
      days: 1,
    },
  ].map((a, i) => {
    const recipient = a.audience === 'ONE_USER' ? approved[12]! : null;
    const recipientCount =
      a.audience === 'ONE_USER'
        ? 1
        : a.audience === 'ALL_AGENTS'
          ? activeAgents.length
          : a.audience === 'ALL_SUBSCRIBERS'
            ? approved.length
            : approved.length + activeAgents.length;
    return {
      id: id(),
      title: a.title,
      body: a.body,
      audience: a.audience as Announcement['audience'],
      recipient: recipient ? { id: recipient.id, name: recipient.name } : null,
      recipientCount,
      readCount: Math.floor(recipientCount * (0.4 + i * 0.1)),
      createdAt: at(a.days, '10:00'),
      createdByName: i % 2 === 0 ? sa.name : 'Ananya Iyer',
    };
  });

  const adBanner: AdBanner = {
    id: id(),
    imageKey: 'media/banners/winter-reading.svg',
    imageUrl: photoUrl('Winter reading: 3 new art titles', '#1f3d33'),
    altText: 'Winter reading: three new art titles this week',
    linkUrl: 'https://interbooks.test/new-arrivals',
    startsAt: at(3, '00:00'),
    endsAt: istInstant(addDays(today, 11), '23:59'),
    live: true,
    updatedAt: at(3, '18:00'),
    updatedByName: sa.name,
  };

  const imports: CatalogueImport[] = [
    {
      id: id(),
      fileName: 'november-arrivals.csv',
      status: 'COMMITTED',
      totalRows: 12,
      validRows: 12,
      errorRows: 0,
      newTitles: 10,
      updatedTitles: 2,
      errors: [],
      createdAt: at(12, '15:00'),
      createdByName: 'Rahul Verma',
      committedAt: at(12, '15:04'),
    },
    {
      id: id(),
      fileName: 'december-draft.csv',
      status: 'HAS_ERRORS',
      totalRows: 8,
      validRows: 6,
      errorRows: 2,
      newTitles: 6,
      updatedTitles: 0,
      errors: [
        { row: 4, column: 'isbn13', message: 'The ISBN check digit is wrong' },
        { row: 7, column: 'authors', message: 'At least one author is required' },
      ],
      createdAt: at(1, '17:20'),
      createdByName: 'Sneha Patil',
      committedAt: null,
    },
  ];

  /* Audit log: a believable recent history ------------------------------------------------- */
  const audit: AuditEntry[] = [];
  const actorFor = (name: string) => {
    const s = staff.find((x) => x.name === name) ?? sa;
    return { id: s.id, name: s.name, role: s.role };
  };
  approved.slice(0, 8).forEach((s) =>
    audit.push({
      id: id(),
      at: s.approvedAt!,
      actor: actorFor(sa.name),
      action: 'subscriber.approve',
      entityType: 'SUBSCRIBER',
      entityId: s.id,
      summary: `Approved ${s.name}`,
      before: { status: 'PENDING_APPROVAL' },
      after: { status: 'APPROVED' },
      ip: '203.0.113.24',
    }),
  );
  subscribers
    .filter((s) => s.status === 'SUSPENDED' || s.status === 'REJECTED')
    .forEach((s) =>
      audit.push({
        id: id(),
        at: at(6, '13:10'),
        actor: actorFor(sa.name),
        action: s.status === 'SUSPENDED' ? 'subscriber.suspend' : 'subscriber.reject',
        entityType: 'SUBSCRIBER',
        entityId: s.id,
        summary: `${s.status === 'SUSPENDED' ? 'Suspended' : 'Rejected'} ${s.name}: ${s.statusReason}`,
        before: null,
        after: { status: s.status },
        ip: '203.0.113.24',
      }),
    );
  batches
    .filter((b) => b.status !== 'CANCELLED')
    .slice(-10)
    .forEach((b) => {
      const s = subscribers.find((x) => x.id === b.subscriberId)!;
      const by = someStaff();
      audit.push({
        id: id(),
        at: b.createdAt,
        actor: actorFor(by),
        action: 'batch.confirm',
        entityType: 'BATCH',
        entityId: b.id,
        summary: `Confirmed ${b.reference} for ${s.name} (${b.copyIds.length} copies)`,
        before: null,
        after: { status: 'CONFIRMED', copies: b.copyIds.length },
        ip: '203.0.113.31',
      });
    });
  copies
    .filter((c) => c.status === 'DAMAGED' || c.status === 'RETIRED')
    .forEach((c) => {
      const last = c.history[c.history.length - 1]!;
      audit.push({
        id: id(),
        at: last.at,
        actor: actorFor(last.actorName ?? sa.name),
        action: c.status === 'RETIRED' ? 'copy.retire' : 'copy.mark_damaged',
        entityType: 'COPY',
        entityId: c.id,
        summary: `${c.code}: ${last.note ?? c.status}`,
        before: { status: last.from },
        after: { status: c.status },
        ip: '203.0.113.31',
      });
    });
  plans.forEach((p) =>
    audit.push({
      id: id(),
      at: p.createdAt,
      actor: actorFor(sa.name),
      action: 'plan.create',
      entityType: 'PLAN',
      entityId: p.id,
      summary: `Created plan ${p.name}`,
      before: null,
      after: { booksPerBatch: p.booksPerBatch, monthlyFeePaise: p.monthlyFeePaise },
      ip: '203.0.113.24',
    }),
  );
  payments
    .filter((p) => p.refunds.length > 0)
    .forEach((p) =>
      audit.push({
        id: id(),
        at: p.refunds[0]!.createdAt,
        actor: null,
        action: 'payment.refund',
        entityType: 'PAYMENT',
        entityId: p.id,
        summary: `Refund recorded from the gateway webhook`,
        before: { refundedPaise: 0 },
        after: { refundedPaise: p.refundedPaise },
        ip: null,
      }),
    );
  audit.sort((a, b) => b.at.localeCompare(a.at));

  // BR-03 (swap rule): at most one batch going out or at home, and one coming back.
  for (const s of subscribers) {
    for (const group of [OUTGOING_BATCH_STATUSES, RETURNING_BATCH_STATUSES]) {
      const held = batches.filter((b) => b.subscriberId === s.id && group.includes(b.status));
      if (held.length > 1) throw new Error(`Demo data broke BR-03 for ${s.name}`);
    }
  }

  return {
    now,
    today,
    rng,
    nextCopyNumber,
    nextBatchNumber,
    categories,
    tags,
    titles,
    copies,
    plans,
    subscribers,
    bucketLists,
    batches,
    replenishments,
    agents,
    slots,
    tasks,
    payments,
    announcements,
    adBanner,
    staff,
    settings,
    audit,
    imports,
  };
}

let current: DemoStore | undefined;

/** The demo world, built on first use. */
export function demoStore(): DemoStore {
  current ??= buildDemoStore();
  return current;
}

/** Start again from the seeded data (tests; the admin gets this on every page reload). */
export function resetDemoStore(now?: Date): DemoStore {
  current = buildDemoStore(now);
  return current;
}
