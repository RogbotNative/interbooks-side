/**
 * The "Add copies" form's values and checks, against the shared `AddCopiesSchema`
 * (@bookz/schemas): 1 to 50 copies, a condition, an optional acquired date and notes.
 */
import { AddCopiesSchema, type AddCopies } from '@bookz/schemas';
import { fieldErrors, type FieldWords } from './zodMessages';

export const ADD_COPIES_FIELDS = ['count', 'condition', 'acquiredOn', 'notes'] as const;
export type AddCopiesField = (typeof ADD_COPIES_FIELDS)[number];

export interface AddCopiesValues {
  count: string;
  /** '' until one is chosen. */
  condition: string;
  /** YYYY-MM-DD from the date picker, or '' for today. */
  acquiredOn: string;
  notes: string;
}

export type AddCopiesErrors = Partial<Record<AddCopiesField, string>> & { form?: string };

export const emptyAddCopies: AddCopiesValues = {
  count: '1',
  condition: '',
  acquiredOn: '',
  notes: '',
};

const words: Record<AddCopiesField, FieldWords> = {
  count: { what: 'how many copies' },
  condition: { what: 'a condition' },
  acquiredOn: { what: 'the date' },
  notes: { what: 'the notes' },
};

export function validateAddCopies(
  values: AddCopiesValues,
): { ok: true; data: AddCopies } | { ok: false; errors: AddCopiesErrors } {
  const count = values.count.trim();
  const result = AddCopiesSchema.safeParse({
    count: /^-?\d+(?:\.\d+)?$/.test(count) ? Number(count) : count,
    condition: values.condition === '' ? undefined : values.condition,
    acquiredOn: values.acquiredOn.trim() === '' ? undefined : values.acquiredOn.trim(),
    notes: values.notes.trim() === '' ? undefined : values.notes.trim(),
  });
  if (result.success) return { ok: true, data: result.data };
  const errors: AddCopiesErrors = fieldErrors(result.error.issues, words);
  if (count === '') errors.count = 'Enter how many copies.';
  return { ok: false, errors };
}

/** "BKZ-000201, BKZ-000202" for a few codes; "BKZ-000201 to BKZ-000250" for many. */
export function describeCodes(codes: readonly string[]): string {
  if (codes.length <= 3) return codes.join(', ');
  return `${codes[0]} to ${codes[codes.length - 1]}`;
}
