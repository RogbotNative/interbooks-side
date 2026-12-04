import { CategoryInputSchema, ListTitlesQuerySchema, TitleCreateSchema } from '@bookz/schemas';
import { describe, expect, it } from 'vitest';
import { fieldErrors, issueMessage, type SchemaIssue } from '../zodMessages';

const words = {
  name: { what: 'the title’s name' },
  authors: { what: 'an author', items: 'authors', item: 'Author' },
  isbn13: { what: 'the ISBN' },
  publishedYear: { what: 'the year' },
  categoryIds: { what: 'categories', items: 'categories', verb: 'Choose' },
};

function issuesOf(input: unknown): SchemaIssue[] {
  const result = TitleCreateSchema.safeParse(input);
  if (result.success) throw new Error('expected the schema to refuse the input');
  return result.error.issues;
}

describe('schema issue messages', () => {
  it('asks for a missing or blank text field by name', () => {
    expect(fieldErrors(issuesOf({ name: '   ', authors: ['A'], publisher: 'P' }), words)).toEqual({
      name: 'Enter the title’s name.',
    });
    expect(fieldErrors(issuesOf({ authors: ['A'], publisher: 'P' }), words).name).toBe(
      'Enter the title’s name.',
    );
  });

  it('takes length limits from the schema', () => {
    const errors = fieldErrors(
      issuesOf({ name: 'x'.repeat(201), authors: ['A'], publisher: 'P' }),
      words,
    );
    expect(errors.name).toBe('Use 200 characters or fewer.');
  });

  it('names the place of a bad item in a list', () => {
    const errors = fieldErrors(
      issuesOf({ name: 'N', authors: ['A', 'b'.repeat(121)], publisher: 'P' }),
      words,
    );
    expect(errors.authors).toBe('Author 2: Use 120 characters or fewer.');
  });

  it('counts list sizes in the field’s own words', () => {
    expect(fieldErrors(issuesOf({ name: 'N', authors: [], publisher: 'P' }), words).authors).toBe(
      'Add at least one author.',
    );
    const id = '3f2a9c1e-8b7d-4e6f-a5c4-000000000001';
    expect(
      fieldErrors(
        issuesOf({ name: 'N', authors: ['A'], publisher: 'P', categoryIds: Array(11).fill(id) }),
        words,
      ).categoryIds,
    ).toBe('Choose at most 10 categories.');
  });

  it('explains number rules: whole numbers and ranges', () => {
    const base = { name: 'N', authors: ['A'], publisher: 'P' };
    expect(fieldErrors(issuesOf({ ...base, publishedYear: 1999.5 }), words).publishedYear).toBe(
      'Use a whole number.',
    );
    expect(fieldErrors(issuesOf({ ...base, publishedYear: 'soon' }), words).publishedYear).toBe(
      'Use a whole number.',
    );
    expect(fieldErrors(issuesOf({ ...base, publishedYear: 1449 }), words).publishedYear).toBe(
      'Use 1450 or more.',
    );
    expect(fieldErrors(issuesOf({ ...base, publishedYear: 2101 }), words).publishedYear).toBe(
      'Use 2100 or less.',
    );
  });

  it('keeps the shared pattern’s own wording', () => {
    const errors = fieldErrors(
      issuesOf({ name: 'N', authors: ['A'], publisher: 'P', isbn13: '12345' }),
      words,
    );
    expect(errors.isbn13).toBe('Use a 13-digit ISBN.');
  });

  it('never shows Zod’s technical defaults', () => {
    const result = CategoryInputSchema.safeParse({ name: '' });
    expect(result.success).toBe(false);
    const message = issueMessage(result.error!.issues[0]!, { what: 'a category name' });
    expect(message).toBe('Enter a category name.');
    expect(message).not.toMatch(/expected|Invalid|>=/);
  });

  it('handles a field-less schema such as the search box', () => {
    const result = ListTitlesQuerySchema.shape.q.safeParse('x'.repeat(101));
    expect(result.success).toBe(false);
    expect(issueMessage(result.error!.issues[0]!, { what: 'a search' })).toBe(
      'Use 100 characters or fewer.',
    );
  });

  it('ignores issues for fields the form doesn’t show', () => {
    const issue: SchemaIssue = { code: 'custom', path: ['images'], message: 'No' };
    expect(fieldErrors([issue], words)).toEqual({});
  });
});
