import { describe, expect, it } from 'vitest';
import { returnPathFrom } from '../returnPath';

describe('returnPathFrom', () => {
  it('returns to the page the user asked for', () => {
    expect(returnPathFrom({ from: '/inventory' })).toBe('/inventory');
    expect(returnPathFrom({ from: '/inventory/import?step=2#rows' })).toBe(
      '/inventory/import?step=2#rows',
    );
  });

  it.each([
    ['no state', undefined],
    ['null', null],
    ['a string state', '/inventory'],
    ['a non-string from', { from: 42 }],
    ['another site', { from: 'https://evil.example/' }],
    ['a protocol-relative URL', { from: '//evil.example/' }],
    ['a backslash trick', { from: '/\\evil.example/' }],
    ['a relative path', { from: 'inventory' }],
    ['the login page', { from: '/login' }],
    ['the login page with a query', { from: '/login?next=/payments' }],
  ])('goes to the start page for %s', (_case, state) => {
    expect(returnPathFrom(state)).toBe('/');
  });
});
