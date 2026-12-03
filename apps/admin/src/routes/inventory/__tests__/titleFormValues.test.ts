import { describe, expect, it } from 'vitest';
import {
  emptyTitleForm,
  normalizeTitleForm,
  validateCreate,
  validateUpdate,
  type TitleFormValues,
} from '../titleFormValues';

const valid: TitleFormValues = {
  ...emptyTitleForm,
  name: 'Monsoon Palaces',
  authors: 'Aditi Rathore',
  publisher: 'Marigold Press',
};

const ids = (count: number) =>
  Array.from(
    { length: count },
    (_, i) => `3f2a9c1e-8b7d-4e6f-a5c4-${String(i + 1).padStart(12, '0')}`,
  );

function createErrors(changes: Partial<TitleFormValues>) {
  const result = validateCreate({ ...valid, ...changes });
  if (result.ok) throw new Error('expected the form to be refused');
  return result.errors;
}

describe('title form: every TitleCreateSchema rule refuses bad input', () => {
  it.each<[string, Partial<TitleFormValues>, string, string]>([
    ['a missing name', { name: '   ' }, 'name', 'Enter the title’s name.'],
    [
      'a name over 200 characters',
      { name: 'x'.repeat(201) },
      'name',
      'Use 200 characters or fewer.',
    ],
    [
      'a subtitle over 200 characters',
      { subtitle: 'x'.repeat(201) },
      'subtitle',
      'Use 200 characters or fewer.',
    ],
    ['no authors', { authors: '' }, 'authors', 'Add at least one author.'],
    ['only blank author lines', { authors: '\n  \n' }, 'authors', 'Add at least one author.'],
    [
      'more than 10 authors',
      { authors: Array.from({ length: 11 }, (_, i) => `Author ${i}`).join('\n') },
      'authors',
      'Use at most 10 authors.',
    ],
    [
      'an author over 120 characters',
      { authors: `Aditi Rathore\n${'b'.repeat(121)}` },
      'authors',
      'Author 2: Use 120 characters or fewer.',
    ],
    ['a missing publisher', { publisher: '' }, 'publisher', 'Enter the publisher.'],
    [
      'a publisher over 120 characters',
      { publisher: 'p'.repeat(121) },
      'publisher',
      'Use 120 characters or fewer.',
    ],
    ['an ISBN that isn’t 13 digits', { isbn13: '12345' }, 'isbn13', 'Use a 13-digit ISBN.'],
    [
      'an ISBN-13 not starting 978/979',
      { isbn13: '1234567890123' },
      'isbn13',
      'Use a 13-digit ISBN.',
    ],
    [
      'an edition over 60 characters',
      { edition: 'e'.repeat(61) },
      'edition',
      'Use 60 characters or fewer.',
    ],
    ['a year before 1450', { publishedYear: '1449' }, 'publishedYear', 'Use 1450 or more.'],
    ['a year after 2100', { publishedYear: '2101' }, 'publishedYear', 'Use 2100 or less.'],
    [
      'a year that isn’t whole',
      { publishedYear: '1999.5' },
      'publishedYear',
      'Use a whole number.',
    ],
    ['a year in words', { publishedYear: 'last year' }, 'publishedYear', 'Use a whole number.'],
    ['zero pages', { pageCount: '0' }, 'pageCount', 'Use 1 or more.'],
    ['more than 5000 pages', { pageCount: '5001' }, 'pageCount', 'Use 5000 or less.'],
    ['a page count that isn’t whole', { pageCount: '12.5' }, 'pageCount', 'Use a whole number.'],
    [
      'a description over 4000 characters',
      { description: 'd'.repeat(4001) },
      'description',
      'Use 4000 characters or fewer.',
    ],
    [
      'more than 10 categories',
      { categoryIds: ids(11) },
      'categoryIds',
      'Choose at most 10 categories.',
    ],
    ['more than 20 tags', { tagIds: ids(21) }, 'tagIds', 'Choose at most 20 tags.'],
  ])('refuses %s', (_case, changes, field, message) => {
    expect(createErrors(changes)).toEqual({ [field]: message });
  });

  it('reports every problem at once, one per field', () => {
    expect(Object.keys(createErrors({ name: '', authors: '', publisher: '' })).sort()).toEqual([
      'authors',
      'name',
      'publisher',
    ]);
  });
});

describe('title form: what a valid form sends', () => {
  it('trims text, splits authors by line and leaves empty optional fields out', () => {
    const result = validateCreate({
      ...valid,
      name: '  Monsoon Palaces ',
      authors: ' Aditi Rathore \n\n Vikram Seth ',
      subtitle: '   ',
      publishedYear: ' 2021 ',
    });
    expect(result).toEqual({
      ok: true,
      data: {
        name: 'Monsoon Palaces',
        authors: ['Aditi Rathore', 'Vikram Seth'],
        publisher: 'Marigold Press',
        publishedYear: 2021,
        categoryIds: [],
        tagIds: [],
      },
    });
  });

  it('accepts an ISBN typed with spaces or hyphens and sends digits only', () => {
    const result = validateCreate({ ...valid, isbn13: '978-0-14 300072-3' });
    expect(result.ok && result.data.isbn13).toBe('9780143000723');
  });

  it('keeps typed text in number fields as text, so the schema can name the problem', () => {
    expect(normalizeTitleForm({ ...valid, pageCount: '300 pages' }).pageCount).toBe('300 pages');
  });
});

describe('title form: editing sends only what changed (TitleUpdateSchema)', () => {
  const saved: TitleFormValues = {
    ...valid,
    subtitle: 'The Water Architecture of Rajasthan',
    edition: 'First edition',
    isbn13: '9780143000723',
    publishedYear: '2021',
    pageCount: '312',
    categoryIds: ids(2),
  };

  it('refuses to save when nothing changed', () => {
    expect(validateUpdate(saved, saved)).toEqual({
      ok: false,
      errors: { form: 'Change something before saving.' },
    });
  });

  it('treats re-ordered categories and stray spaces as no change', () => {
    const same = {
      ...saved,
      name: ` ${saved.name} `,
      categoryIds: [...saved.categoryIds].reverse(),
    };
    expect(validateUpdate(same, saved).ok).toBe(false);
  });

  it('sends one changed field on its own', () => {
    expect(validateUpdate({ ...saved, publisher: 'Lotus Books' }, saved)).toEqual({
      ok: true,
      data: { publisher: 'Lotus Books' },
    });
  });

  it('sends the whole list when a list changes', () => {
    const result = validateUpdate({ ...saved, authors: 'Aditi Rathore\nVikram Seth' }, saved);
    expect(result).toEqual({ ok: true, data: { authors: ['Aditi Rathore', 'Vikram Seth'] } });
  });

  it('clears optional text by sending an empty string', () => {
    expect(validateUpdate({ ...saved, subtitle: '', edition: ' ' }, saved)).toEqual({
      ok: true,
      data: { subtitle: '', edition: '' },
    });
  });

  it('says a saved ISBN, year or page count can’t be removed (TODO(CONTRACT))', () => {
    expect(
      validateUpdate({ ...saved, isbn13: '', publishedYear: '', pageCount: '' }, saved),
    ).toEqual({
      ok: false,
      errors: {
        isbn13: 'A saved ISBN can’t be removed yet.',
        publishedYear: 'A saved year can’t be removed yet.',
        pageCount: 'A saved number of pages can’t be removed yet.',
      },
    });
  });

  it('still applies every field rule when editing', () => {
    expect(validateUpdate({ ...saved, name: 'x'.repeat(201) }, saved)).toEqual({
      ok: false,
      errors: { name: 'Use 200 characters or fewer.' },
    });
  });
});
