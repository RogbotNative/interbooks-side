import { describe, expect, it } from 'vitest';
import {
  AdBannerInputSchema,
  AddCopiesSchema,
  AnnouncementCreateSchema,
  AuthSessionSchema,
  BucketListTitlesSchema,
  ConfirmAllocationSchema,
  CopyStatusChangeSchema,
  DeliveryTaskCreateSchema,
  LoginRequestSchema,
  PasswordResetConfirmSchema,
  PlanCreateSchema,
  PlanUpdateSchema,
  ReasonInputSchema,
  RecordInspectionSchema,
  SettingsUpdateSchema,
  StaffCreateSchema,
  TitleCreateSchema,
  TitleUpdateSchema,
  UploadRequestSchema,
} from '../index.js';

const id = (n: number) => `3f2a9c1e-8b7d-4e6f-a5c4-${String(n).padStart(12, '0')}`;
const ids = (count: number) => Array.from({ length: count }, (_, i) => id(i + 1));
const ok = (schema: { safeParse(v: unknown): { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

describe('plans (BR-01, DECISION-07/10)', () => {
  const plan = { name: 'Reader', booksPerBatch: 6, monthlyFeePaise: 149_900, depositPaise: 0 };

  it.each([6, 8, 10])('accepts %d books per batch', (n) =>
    expect(ok(PlanCreateSchema, { ...plan, booksPerBatch: n })).toBe(true),
  );
  it.each([
    ['5 books per batch', { booksPerBatch: 5 }],
    ['11 books per batch', { booksPerBatch: 11 }],
    ['7.5 books per batch', { booksPerBatch: 7.5 }],
    ['a free plan', { monthlyFeePaise: 0 }],
    ['a negative fee', { monthlyFeePaise: -100 }],
    ['a fee in rupees with paise as a fraction', { monthlyFeePaise: 1499.0001 }],
    ['a negative deposit', { depositPaise: -1 }],
    ['a fee as a string', { monthlyFeePaise: '149900' }],
    ['an empty name', { name: '   ' }],
    ['an unknown field', { currency: 'USD' }],
  ])('rejects %s', (_label, change) =>
    expect(ok(PlanCreateSchema, { ...plan, ...change })).toBe(false),
  );

  it('needs at least one field to update', () => {
    expect(ok(PlanUpdateSchema, {})).toBe(false);
    expect(ok(PlanUpdateSchema, { booksPerBatch: 12 })).toBe(false);
    expect(ok(PlanUpdateSchema, { depositPaise: 300_000 })).toBe(true);
  });
});

describe('catalogue', () => {
  const title = {
    name: 'Monsoon Palaces',
    authors: ['Aditi Rathore'],
    publisher: 'Marigold Press',
  };

  it('accepts a minimal title', () => expect(ok(TitleCreateSchema, title)).toBe(true));
  it.each([
    ['no authors', { authors: [] }],
    ['a bad ISBN', { isbn13: '12345' }],
    ['a year from the future', { publishedYear: 2200 }],
    ['an unknown category id', { categoryIds: ['not-a-uuid'] }],
    ['13 images', { images: Array.from({ length: 13 }, () => ({ fileKey: 'media/a.jpg' })) }],
    ['an image URL instead of a file key', { images: [{ fileKey: 'https://evil.example/x.jpg' }] }],
  ])('rejects a title with %s', (_label, change) =>
    expect(ok(TitleCreateSchema, { ...title, ...change })).toBe(false),
  );

  it('updates only the fields sent: it never fills in defaults', () => {
    expect(TitleUpdateSchema.parse({ name: 'New name' })).toEqual({ name: 'New name' });
    expect(ok(TitleUpdateSchema, {})).toBe(false);
  });

  it.each([0, 51, 2.5])('rejects adding %d copies', (count) =>
    expect(ok(AddCopiesSchema, { count, condition: 'GOOD' })).toBe(false),
  );

  it.each([
    ['a move to RESERVED', { to: 'RESERVED', note: 'by hand' }],
    ['a move to OUT_WITH_SUBSCRIBER', { to: 'OUT_WITH_SUBSCRIBER', note: 'by hand' }],
    ['no note', { to: 'RETIRED' }],
    ['a two-letter note', { to: 'RETIRED', note: 'ok' }],
  ])('refuses a manual status change with %s', (_label, body) =>
    expect(ok(CopyStatusChangeSchema, body)).toBe(false),
  );
});

describe('bucket lists and allocation (BR-01, BR-02)', () => {
  it.each([6, 10])('accepts %d titles', (n) =>
    expect(ok(BucketListTitlesSchema, { titleIds: ids(n) })).toBe(true),
  );
  it.each([0, 5, 11])('rejects %d titles', (n) =>
    expect(ok(BucketListTitlesSchema, { titleIds: ids(n) })).toBe(false),
  );
  it('rejects the same title twice', () => {
    expect(ok(BucketListTitlesSchema, { titleIds: [...ids(5), id(1)] })).toBe(false);
  });

  const confirm = { bucketListId: id(99), copyIds: ids(6), allowShort: false };
  it('accepts a full allocation', () => expect(ok(ConfirmAllocationSchema, confirm)).toBe(true));
  it.each([
    ['no copies', { copyIds: [] }],
    ['11 copies', { copyIds: ids(11) }],
    ['the same copy twice', { copyIds: [id(1), id(1)] }],
    ['no allowShort answer', { allowShort: undefined }],
  ])('rejects an allocation with %s', (_label, change) =>
    expect(ok(ConfirmAllocationSchema, { ...confirm, ...change })).toBe(false),
  );
});

describe('inspection', () => {
  it('accepts a good copy without a note', () =>
    expect(ok(RecordInspectionSchema, { outcome: 'GOOD' })).toBe(true));
  it.each([
    ['a damaged copy without a note', { outcome: 'DAMAGED' }],
    ['a missing copy with a blank note', { outcome: 'MISSING', note: '  ' }],
    ['an unknown outcome', { outcome: 'LOST', note: 'gone' }],
    [
      'a photo URL instead of a key',
      { outcome: 'DAMAGED', note: 'Torn', photoKey: 'https://x.example/p.jpg' },
    ],
  ])('rejects %s', (_label, body) => expect(ok(RecordInspectionSchema, body)).toBe(false));
});

describe('delivery tasks', () => {
  const base = { agentId: id(1), slotId: id(2) };
  it.each([
    ['DELIVERY', { deliveryBatchId: id(3) }],
    ['PICKUP', { pickupBatchId: id(4) }],
    ['SWAP', { deliveryBatchId: id(3), pickupBatchId: id(4) }],
  ])('accepts a %s with the right batches', (type, batches) =>
    expect(ok(DeliveryTaskCreateSchema, { ...base, type, ...batches })).toBe(true),
  );
  it.each([
    ['a DELIVERY with no batch', 'DELIVERY', {}],
    [
      'a DELIVERY with a pickup batch',
      'DELIVERY',
      { deliveryBatchId: id(3), pickupBatchId: id(4) },
    ],
    ['a PICKUP with a batch going out', 'PICKUP', { deliveryBatchId: id(3) }],
    ['a SWAP with only one batch', 'SWAP', { pickupBatchId: id(4) }],
    ['an unknown type', 'COURIER', { deliveryBatchId: id(3) }],
  ])('rejects %s', (_label, type, batches) =>
    expect(ok(DeliveryTaskCreateSchema, { ...base, type, ...batches })).toBe(false),
  );
});

describe('uploads', () => {
  const upload = {
    purpose: 'TITLE_IMAGE',
    fileName: 'cover.jpg',
    contentType: 'image/jpeg',
    sizeBytes: 200_000,
  };
  it('accepts a cover image', () => expect(ok(UploadRequestSchema, upload)).toBe(true));
  it.each([
    ['a PDF as a cover', { contentType: 'application/pdf' }],
    ['an image as a CSV import', { purpose: 'CSV_IMPORT' }],
    ['a 6 MB cover', { sizeBytes: 6 * 1024 * 1024 }],
    ['an empty file', { sizeBytes: 0 }],
    ['an unknown purpose', { purpose: 'AVATAR' }],
  ])('rejects %s', (_label, change) =>
    expect(ok(UploadRequestSchema, { ...upload, ...change })).toBe(false),
  );
});

describe('announcements, banner, settings, staff', () => {
  it.each([
    ['ONE_USER without a recipient', { audience: 'ONE_USER' }],
    ['EVERYONE with a recipient', { audience: 'EVERYONE', recipientUserId: id(1) }],
    ['a 1001-character body', { audience: 'EVERYONE', body: 'x'.repeat(1001) }],
  ])('rejects an announcement to %s', (_label, change) =>
    expect(ok(AnnouncementCreateSchema, { title: 'Hello', body: 'Hi', ...change })).toBe(false),
  );

  const banner = {
    imageKey: 'media/banners/a.jpg',
    altText: 'New arrivals',
    linkUrl: 'https://interbooks.test/new',
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: '2026-12-15T00:00:00.000Z',
  };
  it('accepts a banner with a window', () => expect(ok(AdBannerInputSchema, banner)).toBe(true));
  it.each([
    ['ends before it starts', { endsAt: '2026-11-30T00:00:00.000Z' }],
    ['links over plain http', { linkUrl: 'http://interbooks.test/new' }],
    ['links to javascript:', { linkUrl: 'javascript:alert(1)' }],
  ])('rejects a banner that %s', (_label, change) =>
    expect(ok(AdBannerInputSchema, { ...banner, ...change })).toBe(false),
  );

  const settings = {
    support: {
      phone: '+918045671234',
      email: 'support@interbooks.test',
      whatsapp: null,
      hours: 'Mon–Sat',
    },
    slotTemplates: [{ weekday: 1, startTime: '10:00', endTime: '13:00', capacity: 8 }],
    failureReasons: [{ code: 'NOT_HOME', label: 'Customer not at home', active: true }],
  };
  it('accepts settings with a new slot template (no id yet)', () =>
    expect(ok(SettingsUpdateSchema, settings)).toBe(true));
  it.each([
    [
      'a slot that ends before it starts',
      { slotTemplates: [{ weekday: 1, startTime: '13:00', endTime: '10:00', capacity: 8 }] },
    ],
    [
      'a negative capacity',
      { slotTemplates: [{ weekday: 1, startTime: '10:00', endTime: '13:00', capacity: -1 }] },
    ],
    [
      'weekday 8',
      { slotTemplates: [{ weekday: 8, startTime: '10:00', endTime: '13:00', capacity: 8 }] },
    ],
    [
      'two reasons with one code',
      {
        failureReasons: [
          settings.failureReasons[0],
          { code: 'NOT_HOME', label: 'Again', active: true },
        ],
      },
    ],
    ['no failure reasons', { failureReasons: [] }],
  ])('rejects settings with %s', (_label, change) =>
    expect(ok(SettingsUpdateSchema, { ...settings, ...change })).toBe(false),
  );

  it.each(['SUBSCRIBER', 'AGENT', 'OWNER'])(
    'refuses to create a staff account with role %s',
    (role) =>
      expect(ok(StaffCreateSchema, { name: 'Asha', email: 'asha@interbooks.test', role })).toBe(
        false,
      ),
  );

  it.each([
    ['no reason', {}],
    ['a blank reason', { reason: '   ' }],
  ])('needs a reason, so rejects %s', (_label, body) =>
    expect(ok(ReasonInputSchema, body)).toBe(false),
  );
});

describe('auth', () => {
  it.each([
    ['a bad email', { email: 'not-an-email', password: 'x' }],
    ['an empty password', { email: 'a@interbooks.test', password: '' }],
    ['an extra field', { email: 'a@interbooks.test', password: 'x', role: 'SUPER_ADMIN' }],
  ])('rejects a login with %s', (_label, body) => expect(ok(LoginRequestSchema, body)).toBe(false));

  it('refuses a new password shorter than 12 characters', () => {
    expect(
      ok(PasswordResetConfirmSchema, { token: 't'.repeat(40), newPassword: 'short-pass1' }),
    ).toBe(false);
    expect(
      ok(PasswordResetConfirmSchema, { token: 't'.repeat(40), newPassword: 'long-enough-pass' }),
    ).toBe(true);
  });

  it('refuses a session with an unknown role', () => {
    const user = { id: id(1), name: 'Asha', email: null, phone: null, role: 'ROOT' };
    expect(
      ok(AuthSessionSchema, {
        accessToken: 'a',
        accessTokenExpiresAt: '2026-11-30T10:00:00.000Z',
        user,
      }),
    ).toBe(false);
  });
});
