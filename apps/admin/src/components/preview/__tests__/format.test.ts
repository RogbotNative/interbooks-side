import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatRupees, humanize } from '../format';

describe('formatRupees (hard rule 3: paise in, rupees only on screen)', () => {
  it.each([
    [149900, '₹1,499.00'],
    [0, '₹0.00'],
    [5, '₹0.05'],
    [1234567800, '₹1,23,45,678.00'],
  ])('shows %d paise as %s', (paise, shown) => {
    expect(formatRupees(paise)).toBe(shown);
  });

  it.each([14.99, -100, Number.NaN])('refuses %d: money is whole, non-negative paise', (value) => {
    expect(() => formatRupees(value)).toThrow(RangeError);
  });
});

describe('dates in India Standard Time', () => {
  it('shows a late-evening UTC instant on the next day in IST', () => {
    expect(formatDate('2026-11-30T20:00:00.000Z')).toBe('1 Dec 2026');
    expect(formatDateTime('2026-11-30T20:00:00.000Z')).toMatch(/^1 Dec 2026, 1:30\sam$/);
  });

  it('never shifts a bare calendar date', () => {
    expect(formatDate('2026-12-01')).toBe('1 Dec 2026');
  });

  it('shows a dash for a missing date', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDateTime(null)).toBe('—');
  });
});

describe('humanize', () => {
  it.each([
    ['PICKUP_SCHEDULED', 'Pickup scheduled'],
    ['ACTIVE', 'Active'],
    [null, '—'],
  ])('shows %s as %s', (value, shown) => {
    expect(humanize(value)).toBe(shown);
  });
});
