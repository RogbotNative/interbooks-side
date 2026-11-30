import { describe, expect, it } from 'vitest';
import { canAccess } from '../permissions';

describe('canAccess', () => {
  it('lets a role in when the list names it', () => {
    expect(canAccess('SUPER_ADMIN', ['SUPER_ADMIN'])).toBe(true);
    expect(canAccess('STAFF', ['SUPER_ADMIN', 'STAFF'])).toBe(true);
  });

  it('keeps Staff out of a Super-Admin-only list', () => {
    expect(canAccess('STAFF', ['SUPER_ADMIN'])).toBe(false);
  });

  it('denies by default', () => {
    expect(canAccess(null, ['SUPER_ADMIN', 'STAFF'])).toBe(false);
    expect(canAccess(undefined, ['SUPER_ADMIN', 'STAFF'])).toBe(false);
    expect(canAccess('SUPER_ADMIN', [])).toBe(false);
    expect(canAccess('SUPER_ADMIN', undefined)).toBe(false);
    expect(canAccess('SUPER_ADMIN', null)).toBe(false);
  });
});
