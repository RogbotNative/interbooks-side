import { describe, expect, it } from 'vitest';
import { validateCategoryName, validateCategoryRename, validateTagName } from '../nameValues';

describe('category names follow CategoryInputSchema', () => {
  it.each([
    ['nothing', '', 'Enter a name.'],
    ['only spaces', '   ', 'Enter a name.'],
    ['61 characters', 'c'.repeat(61), 'Use 60 characters or fewer.'],
  ])('refuses %s', (_case, name, error) => {
    expect(validateCategoryName(name)).toEqual({ ok: false, error });
  });

  it('takes 60 characters, trimmed', () => {
    expect(validateCategoryName(` ${'c'.repeat(60)} `)).toEqual({
      ok: true,
      data: { name: 'c'.repeat(60) },
    });
  });
});

describe('tag names follow TagInputSchema', () => {
  it.each([
    ['nothing', '', 'Enter a name.'],
    ['only spaces', ' \t ', 'Enter a name.'],
    ['41 characters', 't'.repeat(41), 'Use 40 characters or fewer.'],
  ])('refuses %s', (_case, name, error) => {
    expect(validateTagName(name)).toEqual({ ok: false, error });
  });

  it('takes 40 characters, trimmed', () => {
    expect(validateTagName(`${'t'.repeat(40)}  `)).toEqual({
      ok: true,
      data: { name: 't'.repeat(40) },
    });
  });
});

describe('renaming a category', () => {
  it('refuses the same name, even with spaces around it', () => {
    const error = { ok: false, error: 'Change the name before saving.' };
    expect(validateCategoryRename('Travel', 'Travel')).toEqual(error);
    expect(validateCategoryRename('  Travel ', 'Travel')).toEqual(error);
  });

  it('still checks the new name', () => {
    expect(validateCategoryRename('', 'Travel')).toEqual({ ok: false, error: 'Enter a name.' });
  });

  it('takes a change of case', () => {
    expect(validateCategoryRename('travel', 'Travel')).toEqual({
      ok: true,
      data: { name: 'travel' },
    });
  });
});
