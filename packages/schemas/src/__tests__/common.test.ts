import { describe, expect, it } from 'vitest';
import {
  ApiErrorSchema,
  CopyCodeSchema,
  IndianMobileSchema,
  Isbn13Schema,
  PageQuerySchema,
  PaiseSchema,
  PincodeSchema,
  TimeOfDaySchema,
} from '../common.js';
import { isAdminRole, ROLE_LABELS, RoleSchema } from '../roles.js';

const ok = (schema: { safeParse(v: unknown): { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

describe('money (hard rule 3)', () => {
  it.each([0, 1, 149_900, Number.MAX_SAFE_INTEGER])('accepts %d paise', (v) => {
    expect(ok(PaiseSchema, v)).toBe(true);
  });
  it.each([-1, 1499.5, 0.1, '149900', Number.MAX_SAFE_INTEGER + 2, Number.NaN, null])(
    'rejects %j',
    (v) => {
      expect(ok(PaiseSchema, v)).toBe(false);
    },
  );
});

describe('formats', () => {
  it.each(['BKZ-000123', 'BKZ-999999'])('accepts the copy code %s', (v) =>
    expect(ok(CopyCodeSchema, v)).toBe(true),
  );
  it.each(['BKZ-123', 'bkz-000123', 'BKZ-0001234', ' BKZ-000123', 'XYZ-000123'])(
    'rejects the copy code %j',
    (v) => expect(ok(CopyCodeSchema, v)).toBe(false),
  );

  it.each(['+919876543210', '+916000000000'])('accepts the mobile %s', (v) =>
    expect(ok(IndianMobileSchema, v)).toBe(true),
  );
  it.each(['9876543210', '+915876543210', '+91987654321', '+9198765432101', '+449876543210'])(
    'rejects the mobile %j',
    (v) => expect(ok(IndianMobileSchema, v)).toBe(false),
  );

  it.each(['560034', '110001'])('accepts the PIN code %s', (v) =>
    expect(ok(PincodeSchema, v)).toBe(true),
  );
  it.each(['056003', '56003', '5600345', 'ABCDEF'])('rejects the PIN code %j', (v) =>
    expect(ok(PincodeSchema, v)).toBe(false),
  );

  it.each(['9781234567897', '9791234567896'])('accepts the ISBN %s', (v) =>
    expect(ok(Isbn13Schema, v)).toBe(true),
  );
  it.each(['978-1234567897', '1234567890', '9771234567897', '97812345678'])(
    'rejects the ISBN %j',
    (v) => expect(ok(Isbn13Schema, v)).toBe(false),
  );

  it.each(['00:00', '09:30', '23:59'])('accepts the time %s', (v) =>
    expect(ok(TimeOfDaySchema, v)).toBe(true),
  );
  it.each(['24:00', '9:30', '12:60', '12.30'])('rejects the time %j', (v) =>
    expect(ok(TimeOfDaySchema, v)).toBe(false),
  );
});

describe('pagination', () => {
  it('defaults the limit to 25 and reads it from a query string', () => {
    expect(PageQuerySchema.parse({})).toEqual({ limit: 25 });
    expect(PageQuerySchema.parse({ limit: '40', cursor: 'abc' })).toEqual({
      limit: 40,
      cursor: 'abc',
    });
  });
  it.each([{ limit: '0' }, { limit: '101' }, { limit: '2.5' }, { limit: 'ten' }, { cursor: '' }])(
    'rejects %j',
    (v) => expect(ok(PageQuerySchema, v)).toBe(false),
  );
});

describe('error envelope', () => {
  it('accepts { code, message, details? }', () => {
    expect(ok(ApiErrorSchema, { code: 'BUCKET_LIST_LOCKED', message: 'Locked' })).toBe(true);
    expect(ok(ApiErrorSchema, { code: 'NOT_FOUND', message: 'No', details: { id: 'x' } })).toBe(
      true,
    );
  });
  it.each([
    ['an unknown code', { code: 'OOPS', message: 'x' }],
    ['an empty message', { code: 'NOT_FOUND', message: '' }],
    ['a stack trace field', { code: 'INTERNAL', message: 'x', stack: 'at foo.ts:1' }],
  ])('rejects %s', (_label, v) => expect(ok(ApiErrorSchema, v)).toBe(false));
});

describe('roles', () => {
  it('has exactly the four roles from PRODUCT.md §2, each with a label', () => {
    expect(RoleSchema.options).toEqual(['SUPER_ADMIN', 'STAFF', 'SUBSCRIBER', 'AGENT']);
    expect(Object.keys(ROLE_LABELS).sort()).toEqual([...RoleSchema.options].sort());
  });
  it.each(['SUPER_ADMIN', 'STAFF'])('lets %s use the admin app', (role) =>
    expect(isAdminRole(role)).toBe(true),
  );
  it.each(['SUBSCRIBER', 'AGENT', 'super_admin', '', null, undefined, 1])(
    'keeps %j out of the admin app',
    (role) => expect(isAdminRole(role)).toBe(false),
  );
});
