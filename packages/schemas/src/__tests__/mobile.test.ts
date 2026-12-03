import { describe, expect, it } from 'vitest';
import {
  AcceptConsentsSchema,
  AddressInputSchema,
  AppVersionSchema,
  BucketListDraftSchema,
  CheckoutRequestSchema,
  compareVersions,
  CompleteTaskSchema,
  EmailSignUpSchema,
  FailTaskSchema,
  ListMyTasksQuerySchema,
  NotificationSchema,
  OtpRequestSchema,
  OtpVerifySchema,
  ProofUploadRequestSchema,
  RateLimitReasonSchema,
  ReplenishmentCreateSchema,
} from '../index.js';

const id = (n: number) => `3f2a9c1e-8b7d-4e6f-a5c4-${String(n).padStart(12, '0')}`;
const ids = (count: number) => Array.from({ length: count }, (_, i) => id(i + 1));
const ok = (schema: { safeParse(v: unknown): { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

describe('mobile sign-in', () => {
  it('accepts a 6-digit code', () => {
    expect(ok(OtpVerifySchema, { challengeId: id(1), code: '042917' })).toBe(true);
  });
  it.each(['12345', '1234567', 'abcdef', '12 345', ''])('rejects the code %j', (code) => {
    expect(ok(OtpVerifySchema, { challengeId: id(1), code })).toBe(false);
  });
  it.each(['9876543210', '+15551234567', '+910000000000'])('rejects the phone %j', (phone) => {
    expect(ok(OtpRequestSchema, { phone })).toBe(false);
  });
  it('names each reason a sign-in can be rate limited', () => {
    expect(RateLimitReasonSchema.options).toEqual([
      'COOLDOWN',
      'RESEND_LIMIT',
      'TOO_MANY_ATTEMPTS',
      'PHONE_LIMIT',
      'TOO_MANY_REQUESTS',
    ]);
    expect(ok(RateLimitReasonSchema, 'SLOW_DOWN')).toBe(false);
  });
  it('refuses a short password at sign-up', () => {
    expect(
      ok(EmailSignUpSchema, { name: 'Asha', email: 'asha@example.in', password: 'short' }),
    ).toBe(false);
  });
  it('refuses a role at sign-up: subscribers only', () => {
    expect(
      ok(EmailSignUpSchema, {
        name: 'Asha',
        email: 'asha@example.in',
        password: 'long-enough-password',
        role: 'SUPER_ADMIN',
      }),
    ).toBe(false);
  });
});

describe('onboarding', () => {
  it('rejects a bad PIN code in the address', () => {
    const address = {
      line1: '12, 4th Cross',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '05603',
    };
    expect(ok(AddressInputSchema, address)).toBe(false);
    expect(ok(AddressInputSchema, { ...address, pincode: '560034' })).toBe(true);
  });
  it.each([
    [
      'the same policy twice',
      [
        { kind: 'TERMS', version: '2026-11' },
        { kind: 'TERMS', version: '2026-11' },
      ],
    ],
    ['an unknown policy', [{ kind: 'MARKETING', version: '1' }]],
    ['nothing', []],
  ])('refuses to accept %s', (_label, accepted) => {
    expect(ok(AcceptConsentsSchema, { accepted })).toBe(false);
  });
});

describe('bucket list draft (BR-02)', () => {
  it.each([0, 3, 10])('saves a draft of %d titles', (n) => {
    expect(ok(BucketListDraftSchema, { titleIds: ids(n) })).toBe(true);
  });
  it('refuses 11 titles', () =>
    expect(ok(BucketListDraftSchema, { titleIds: ids(11) })).toBe(false));
  it('refuses the same title twice', () => {
    expect(ok(BucketListDraftSchema, { titleIds: [id(1), id(2), id(1)] })).toBe(false);
  });
});

describe('checkout (hard rule 4)', () => {
  it('takes only the plan: amounts always come from the server', () => {
    expect(ok(CheckoutRequestSchema, { planId: id(1) })).toBe(true);
    expect(ok(CheckoutRequestSchema, { planId: id(1), amountPaise: 100 })).toBe(false);
    expect(ok(CheckoutRequestSchema, { planId: id(1), status: 'ACTIVE' })).toBe(false);
  });
});

describe('agent task completion', () => {
  const proof = { photoKey: 'proofs/abc/photo.jpg', receiverName: 'Meera' };
  const checklist = [
    { copyId: id(1), collected: true },
    { copyId: id(2), collected: false },
  ];

  it.each([
    ['a delivery', { deliveryProof: proof }],
    ['a pickup', { pickupProof: proof, pickupChecklist: checklist }],
    ['a swap', { deliveryProof: proof, pickupProof: proof, pickupChecklist: checklist }],
  ])('accepts %s', (_label, body) => expect(ok(CompleteTaskSchema, body)).toBe(true));

  it.each([
    ['no proof at all', {}],
    ['a pickup proof without its checklist', { pickupProof: proof }],
    ['a checklist without the pickup proof', { deliveryProof: proof, pickupChecklist: checklist }],
    ['a copy listed twice', { pickupProof: proof, pickupChecklist: [checklist[0], checklist[0]] }],
    [
      '11 copies on the checklist',
      {
        pickupProof: proof,
        pickupChecklist: ids(11).map((copyId) => ({ copyId, collected: true })),
      },
    ],
    ['a blank receiver name', { deliveryProof: { ...proof, receiverName: '  ' } }],
    [
      'a photo URL instead of a key',
      { deliveryProof: { ...proof, photoKey: 'https://evil.example/p.jpg' } },
    ],
  ])('refuses %s', (_label, body) => expect(ok(CompleteTaskSchema, body)).toBe(false));

  it.each(['not_home', 'NOT HOME', 'X', ''])('refuses the failure reason code %j', (reasonCode) => {
    expect(ok(FailTaskSchema, { reasonCode })).toBe(false);
  });

  it.each([
    ['a PDF', { contentType: 'application/pdf' }],
    ['a 9 MB photo', { sizeBytes: 9 * 1024 * 1024 }],
  ])('refuses to upload %s as proof', (_label, change) => {
    const upload = {
      taskId: id(1),
      fileName: 'proof.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 500_000,
    };
    expect(ok(ProofUploadRequestSchema, upload)).toBe(true);
    expect(ok(ProofUploadRequestSchema, { ...upload, ...change })).toBe(false);
  });

  it('refuses an unknown task view', () => {
    expect(ok(ListMyTasksQuerySchema, { view: 'YESTERDAY' })).toBe(false);
    expect(ok(ListMyTasksQuerySchema, { view: 'TODAY', updatedSince: 'yesterday' })).toBe(false);
  });

  it('refuses a replenishment without a real slot id', () => {
    expect(ok(ReplenishmentCreateSchema, { slotId: 'saturday-morning' })).toBe(false);
  });
});

describe('inbox and app version', () => {
  const notification = {
    id: id(1),
    kind: 'BATCH',
    title: 'On its way',
    body: 'Your batch leaves today.',
    deepLink: '/my-books',
    readAt: null,
    createdAt: '2026-11-30T05:30:00.000Z',
    updatedAt: '2026-11-30T05:30:00.000Z',
  };
  it('accepts an app route as a deep link', () =>
    expect(ok(NotificationSchema, notification)).toBe(true));
  it.each(['https://evil.example/phish', 'javascript:alert(1)', 'my-books'])(
    'refuses the deep link %j: in-app routes only',
    (deepLink) => expect(ok(NotificationSchema, { ...notification, deepLink })).toBe(false),
  );

  const version = {
    platform: 'ANDROID',
    latest: '1.10.0',
    minimumSupported: '1.9.0',
    downloadUrl: 'https://interbooks.test/download',
  };
  it('compares versions numerically, not as text', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBe(1);
    expect(compareVersions('2.0.0', '2.0.0')).toBe(0);
    expect(ok(AppVersionSchema, version)).toBe(true);
  });
  it.each([
    ['a minimum newer than the latest', { minimumSupported: '1.11.0' }],
    ['a version that is not major.minor.patch', { latest: 'v1.10' }],
    ['a plain http download link', { downloadUrl: 'http://interbooks.test/download' }],
    ['an unknown platform', { platform: 'WINDOWS' }],
  ])('refuses %s', (_label, change) =>
    expect(ok(AppVersionSchema, { ...version, ...change })).toBe(false),
  );
});
