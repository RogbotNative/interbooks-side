/**
 * Checks for the one-field category and tag forms, against the shared `CategoryInputSchema`
 * (1 to 60 characters) and `TagInputSchema` (1 to 40) from @bookz/schemas. Both trim first.
 */
import {
  CategoryInputSchema,
  TagInputSchema,
  type CategoryInput,
  type TagInput,
} from '@bookz/schemas';
import { fieldErrors, type SchemaIssue } from './zodMessages';

export type NameCheck<T> = { ok: true; data: T } | { ok: false; error: string };

function nameError(issues: readonly SchemaIssue[]): string {
  return fieldErrors(issues, { name: { what: 'a name' } }).name ?? 'Check the name.';
}

export function validateCategoryName(name: string): NameCheck<CategoryInput> {
  const result = CategoryInputSchema.safeParse({ name });
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: nameError(result.error.issues) };
}

export function validateTagName(name: string): NameCheck<TagInput> {
  const result = TagInputSchema.safeParse({ name });
  return result.success
    ? { ok: true, data: result.data }
    : { ok: false, error: nameError(result.error.issues) };
}

/** A rename must change the name; a change of case alone counts. */
export function validateCategoryRename(name: string, current: string): NameCheck<CategoryInput> {
  const result = validateCategoryName(name);
  if (result.ok && result.data.name === current) {
    return { ok: false, error: 'Change the name before saving.' };
  }
  return result;
}
