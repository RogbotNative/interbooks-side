import { describe, expect, it } from 'vitest';
import {
  describeCodes,
  emptyAddCopies,
  validateAddCopies,
  type AddCopiesValues,
} from '../addCopiesValues';

const valid: AddCopiesValues = { ...emptyAddCopies, count: '3', condition: 'GOOD' };

function errorsFor(changes: Partial<AddCopiesValues>) {
  const result = validateAddCopies({ ...valid, ...changes });
  if (result.ok) throw new Error('expected the form to be refused');
  return result.errors;
}

describe('add copies: every AddCopiesSchema rule refuses bad input', () => {
  it.each<[string, Partial<AddCopiesValues>, string, string]>([
    ['no count', { count: ' ' }, 'count', 'Enter how many copies.'],
    ['zero copies', { count: '0' }, 'count', 'Use 1 or more.'],
    ['more than 50 copies', { count: '51' }, 'count', 'Use 50 or less.'],
    ['part of a copy', { count: '2.5' }, 'count', 'Use a whole number.'],
    ['a count in words', { count: 'three' }, 'count', 'Use a whole number.'],
    ['no condition', { condition: '' }, 'condition', 'Choose a condition.'],
    ['an unknown condition', { condition: 'MINT' }, 'condition', 'Choose a condition.'],
    ['an impossible date', { acquiredOn: '2026-13-45' }, 'acquiredOn', 'Check the date.'],
    [
      'notes over 500 characters',
      { notes: 'n'.repeat(501) },
      'notes',
      'Use 500 characters or fewer.',
    ],
  ])('refuses %s', (_case, changes, field, message) => {
    expect(errorsFor(changes)).toEqual({ [field]: message });
  });
});

describe('add copies: what a valid form sends', () => {
  it('sends the count as a number and leaves empty optional fields out', () => {
    expect(validateAddCopies({ ...valid, notes: '  ' })).toEqual({
      ok: true,
      data: { count: 3, condition: 'GOOD' },
    });
  });

  it('sends the date and trimmed notes when given', () => {
    expect(
      validateAddCopies({ ...valid, acquiredOn: '2026-11-30', notes: ' Donated by a member ' }),
    ).toEqual({
      ok: true,
      data: { count: 3, condition: 'GOOD', acquiredOn: '2026-11-30', notes: 'Donated by a member' },
    });
  });
});

describe('describing new copy codes', () => {
  it('lists a few and gives the range of many', () => {
    expect(describeCodes(['BKZ-000201'])).toBe('BKZ-000201');
    expect(describeCodes(['BKZ-000201', 'BKZ-000202', 'BKZ-000203'])).toBe(
      'BKZ-000201, BKZ-000202, BKZ-000203',
    );
    expect(describeCodes(['BKZ-000201', 'BKZ-000202', 'BKZ-000203', 'BKZ-000204'])).toBe(
      'BKZ-000201 to BKZ-000204',
    );
  });
});
