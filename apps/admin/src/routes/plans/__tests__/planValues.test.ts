import { describe, expect, it } from 'vitest';
import { plan } from '../../subscribers/__tests__/fixtures';
import { fieldErrorsFrom, planToForm, toPlanCreate, toPlanUpdate } from '../planValues';

const valid = {
  name: 'Reader',
  description: '',
  booksPerBatch: '6',
  monthlyFee: '1499',
  deposit: '0',
};

describe('toPlanCreate checks with PlanCreateSchema', () => {
  it('accepts every books-per-batch value from 6 to 10 (BR-01)', () => {
    for (const books of ['6', '7', '8', '9', '10']) {
      expect(toPlanCreate({ ...valid, booksPerBatch: books }).ok).toBe(true);
    }
  });

  it('refuses a name of more than 60 characters but accepts exactly 60', () => {
    expect(toPlanCreate({ ...valid, name: 'x'.repeat(60) }).ok).toBe(true);
    expect(toPlanCreate({ ...valid, name: 'x'.repeat(61) })).toEqual({
      ok: false,
      errors: { name: 'Give the plan a name of up to 60 characters.' },
    });
  });

  it('trims the name', () => {
    const result = toPlanCreate({ ...valid, name: '  Reader  ' });
    expect(result.ok && result.data.name).toBe('Reader');
  });

  it('reports every bad field at once', () => {
    const result = toPlanCreate({
      name: '',
      description: '',
      booksPerBatch: '4',
      monthlyFee: '0',
      deposit: '',
    });
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(
      ['booksPerBatch', 'deposit', 'monthlyFee', 'name'].sort(),
    );
  });
});

describe('toPlanUpdate sends only what changed', () => {
  const original = plan();
  const same = toPlanCreate(planToForm(original));

  it('returns null when nothing changed', () => {
    expect(same.ok).toBe(true);
    if (same.ok) expect(toPlanUpdate(original, same.data)).toBeNull();
  });

  it('returns only the changed fields', () => {
    const changed = toPlanCreate({ ...planToForm(original), deposit: '2000' });
    expect(changed.ok && toPlanUpdate(original, changed.data)).toEqual({ depositPaise: 200000 });
  });
});

describe('fieldErrorsFrom maps the API’s paths onto the form', () => {
  it('maps paise fields to the rupee inputs and ignores unknown paths', () => {
    expect(
      fieldErrorsFrom([
        { path: 'monthlyFeePaise', message: 'Too small' },
        { path: 'depositPaise', message: 'Too big' },
        { path: 'somethingElse', message: 'Ignored' },
      ]),
    ).toEqual({ monthlyFee: 'Too small', deposit: 'Too big' });
  });
});
