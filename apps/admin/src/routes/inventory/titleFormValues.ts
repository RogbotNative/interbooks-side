/**
 * The title form's values and their checks. Every rule comes from the shared schemas
 * (`TitleCreateSchema`, `TitleUpdateSchema` in @bookz/schemas); this file only turns typed text
 * into the shapes they check, and their issues into messages.
 */
import {
  TitleCreateSchema,
  TitleUpdateSchema,
  type Title,
  type TitleCreate,
  type TitleUpdate,
} from '@bookz/schemas';
import { fieldErrors, type FieldWords } from './zodMessages';

/** The fields, in the order they appear on the form (the first error gets focus). */
export const TITLE_FIELDS = [
  'name',
  'subtitle',
  'authors',
  'publisher',
  'edition',
  'isbn13',
  'publishedYear',
  'pageCount',
  'description',
  'categoryIds',
  'tagIds',
] as const;
export type TitleField = (typeof TITLE_FIELDS)[number];

/** What the form holds: text as typed, plus the ticked category and tag ids. */
export interface TitleFormValues {
  name: string;
  subtitle: string;
  /** One author per line. */
  authors: string;
  publisher: string;
  edition: string;
  isbn13: string;
  publishedYear: string;
  pageCount: string;
  description: string;
  categoryIds: string[];
  tagIds: string[];
}

export type TitleFormErrors = Partial<Record<TitleField, string>> & {
  /** A problem with the form as a whole. */
  form?: string;
};

export type TitleValidation<T> = { ok: true; data: T } | { ok: false; errors: TitleFormErrors };

export const emptyTitleForm: TitleFormValues = {
  name: '',
  subtitle: '',
  authors: '',
  publisher: '',
  edition: '',
  isbn13: '',
  publishedYear: '',
  pageCount: '',
  description: '',
  categoryIds: [],
  tagIds: [],
};

/** A saved title, as the edit form starts. */
export function titleToForm(title: Title): TitleFormValues {
  return {
    name: title.name,
    subtitle: title.subtitle ?? '',
    authors: title.authors.join('\n'),
    publisher: title.publisher,
    edition: title.edition ?? '',
    isbn13: title.isbn13 ?? '',
    publishedYear: title.publishedYear?.toString() ?? '',
    pageCount: title.pageCount?.toString() ?? '',
    description: title.description ?? '',
    categoryIds: title.categories.map((category) => category.id),
    tagIds: title.tags.map((tag) => tag.id),
  };
}

export const titleFieldWords: Record<TitleField, FieldWords> = {
  name: { what: 'the title’s name' },
  subtitle: { what: 'the subtitle' },
  authors: { what: 'an author', items: 'authors', item: 'Author' },
  publisher: { what: 'the publisher' },
  edition: { what: 'the edition' },
  isbn13: { what: 'the ISBN' },
  publishedYear: { what: 'the year' },
  pageCount: { what: 'the number of pages' },
  description: { what: 'the description' },
  categoryIds: { what: 'the categories', items: 'categories', verb: 'Choose' },
  tagIds: { what: 'the tags', items: 'tags', verb: 'Choose' },
};

/**
 * The form as the API would take it: text trimmed, empty optional fields left out, one author per
 * non-blank line, and spaces or hyphens taken out of the ISBN ("978-0-14-…" as printed on books).
 * Text typed into a number field stays text, so the schema reports it.
 */
export function normalizeTitleForm(values: TitleFormValues): Record<TitleField, unknown> {
  return {
    name: values.name.trim(),
    subtitle: optionalText(values.subtitle),
    authors: values.authors
      .split('\n')
      .map((author) => author.trim())
      .filter((author) => author !== ''),
    publisher: values.publisher.trim(),
    edition: optionalText(values.edition),
    isbn13: optionalText(values.isbn13.replace(/[\s-]/g, '')),
    publishedYear: optionalNumber(values.publishedYear),
    pageCount: optionalNumber(values.pageCount),
    description: optionalText(values.description),
    categoryIds: values.categoryIds,
    tagIds: values.tagIds,
  };
}

/** Checks a new title against `TitleCreateSchema`. */
export function validateCreate(values: TitleFormValues): TitleValidation<TitleCreate> {
  const result = TitleCreateSchema.safeParse(normalizeTitleForm(values));
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, errors: fieldErrors(result.error.issues, titleFieldWords) };
}

/** Optional text the API clears when sent as ''. */
const CLEARABLE: readonly TitleField[] = ['subtitle', 'edition', 'description'];

/**
 * TODO(CONTRACT): TitleUpdate can't clear a saved ISBN, year or page count (they aren't
 * nullable), so the form says so rather than quietly keeping the old value.
 */
const CANT_CLEAR: Partial<Record<TitleField, string>> = {
  isbn13: 'A saved ISBN can’t be removed yet.',
  publishedYear: 'A saved year can’t be removed yet.',
  pageCount: 'A saved number of pages can’t be removed yet.',
};

/**
 * Checks an edited title: the whole form against `TitleCreateSchema` first (the same field rules),
 * then only the changed fields, which are all the PATCH sends, against `TitleUpdateSchema`.
 */
export function validateUpdate(
  values: TitleFormValues,
  saved: TitleFormValues,
): TitleValidation<TitleUpdate> {
  const checked = validateCreate(values);
  if (!checked.ok) return checked;

  const now = normalizeTitleForm(values);
  const before = normalizeTitleForm(saved);
  const patch: Record<string, unknown> = {};
  const errors: TitleFormErrors = {};

  for (const field of TITLE_FIELDS) {
    if (same(field, now[field], before[field])) continue;
    if (now[field] === undefined) {
      if (CLEARABLE.includes(field)) patch[field] = '';
      else errors[field] = CANT_CLEAR[field] ?? `Enter ${titleFieldWords[field].what}.`;
    } else {
      patch[field] = checked.data[field];
    }
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const result = TitleUpdateSchema.safeParse(patch);
  if (result.success) return { ok: true, data: result.data };
  const fields = fieldErrors(result.error.issues, titleFieldWords);
  // The schema's only whole-form rule: "send at least one field to change".
  return {
    ok: false,
    errors: Object.keys(fields).length > 0 ? fields : { form: 'Change something before saving.' },
  };
}

function optionalText(value: string): string | undefined {
  const text = value.trim();
  return text === '' ? undefined : text;
}

function optionalNumber(value: string): number | string | undefined {
  const text = value.trim();
  if (text === '') return undefined;
  return /^-?\d+(?:\.\d+)?$/.test(text) ? Number(text) : text;
}

/** Category and tag order doesn't matter; author order does. */
function same(field: TitleField, a: unknown, b: unknown): boolean {
  if (field === 'categoryIds' || field === 'tagIds') {
    return (
      JSON.stringify([...(a as string[])].sort()) === JSON.stringify([...(b as string[])].sort())
    );
  }
  return JSON.stringify(a) === JSON.stringify(b);
}
