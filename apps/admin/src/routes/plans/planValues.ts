import type { Plan, PlanCreate, PlanUpdate } from '@bookz/api-client';
import {
  BOOKS_PER_BATCH_MAX,
  BOOKS_PER_BATCH_MIN,
  PlanCreateSchema,
  PlanUpdateSchema,
} from '@bookz/schemas';
import { paiseToRupeesInput, parseRupeesToPaise } from './money';

/**
 * The plan form's text values, and how they become a PlanCreate. Every rule comes from the
 * shared PlanCreateSchema (BR-01 books per batch 6–10, fee of at least 1 paisa, deposit of 0 or
 * more); this file only turns text into numbers and the schema's problems into words.
 */
export interface PlanFormValues {
  name: string;
  description: string;
  booksPerBatch: string;
  monthlyFee: string;
  deposit: string;
}

export type PlanField = keyof PlanFormValues;
export type FieldErrors = Partial<Record<PlanField, string>>;

/** The order the fields appear in, for focusing the first problem. */
export const PLAN_FIELDS: readonly PlanField[] = [
  'name',
  'description',
  'booksPerBatch',
  'monthlyFee',
  'deposit',
];

export const NAME_MAX = PlanCreateSchema.shape.name.maxLength ?? 60;
export const DESCRIPTION_MAX = PlanCreateSchema.shape.description.unwrap().maxLength ?? 500;

/** The schema's field names, mapped to the form's. */
const fieldOf: Record<keyof PlanCreate, PlanField> = {
  name: 'name',
  description: 'description',
  booksPerBatch: 'booksPerBatch',
  monthlyFeePaise: 'monthlyFee',
  depositPaise: 'deposit',
};

const schemaMessages: Record<PlanField, string> = {
  name: `Give the plan a name of up to ${NAME_MAX} characters.`,
  description: `Keep the description to ${DESCRIPTION_MAX} characters or fewer.`,
  booksPerBatch: `Books per batch must be from ${BOOKS_PER_BATCH_MIN} to ${BOOKS_PER_BATCH_MAX}.`,
  monthlyFee: 'The monthly fee must be more than ₹0.',
  deposit: 'Enter the deposit in rupees, or 0 for no deposit.',
};

export const emptyPlanForm: PlanFormValues = {
  name: '',
  description: '',
  booksPerBatch: '',
  monthlyFee: '',
  deposit: '',
};

export function planToForm(plan: Plan): PlanFormValues {
  return {
    name: plan.name,
    description: plan.description ?? '',
    booksPerBatch: String(plan.booksPerBatch),
    monthlyFee: paiseToRupeesInput(plan.monthlyFeePaise),
    deposit: paiseToRupeesInput(plan.depositPaise),
  };
}

function parseBooks(text: string): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, error: 'Enter the number of books per batch.' };
  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Use a whole number from ${BOOKS_PER_BATCH_MIN} to ${BOOKS_PER_BATCH_MAX}.`,
    };
  }
  return { ok: true, value: Number(trimmed) };
}

export type PlanCheck = { ok: true; data: PlanCreate } | { ok: false; errors: FieldErrors };

/** Text → PlanCreate, checked with PlanCreateSchema. Nothing is sent unless this passes. */
export function toPlanCreate(values: PlanFormValues): PlanCheck {
  const errors: FieldErrors = {};
  const books = parseBooks(values.booksPerBatch);
  if (!books.ok) errors.booksPerBatch = books.error;
  const fee = parseRupeesToPaise(values.monthlyFee);
  if (!fee.ok) errors.monthlyFee = fee.error;
  const deposit = parseRupeesToPaise(values.deposit);
  if (!deposit.ok) {
    errors.deposit =
      values.deposit.trim() === ''
        ? 'Enter the deposit in rupees, or 0 for no deposit.'
        : deposit.error;
  }

  const description = values.description.trim();
  const parsed = PlanCreateSchema.safeParse({
    name: values.name,
    description: description === '' ? undefined : description,
    booksPerBatch: books.ok ? books.value : Number.NaN,
    monthlyFeePaise: fee.ok ? fee.paise : Number.NaN,
    depositPaise: deposit.ok ? deposit.paise : Number.NaN,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = fieldOf[issue.path[0] as keyof PlanCreate];
      if (field && !errors[field]) errors[field] = schemaMessages[field];
    }
  }

  if (Object.keys(errors).length > 0 || !parsed.success) return { ok: false, errors };
  return { ok: true, data: parsed.data };
}

/**
 * Only what changed, as a PlanUpdate; null when nothing did. A cleared description is sent as ""
 * (the contract has no null for it).
 * TODO(DECISION-10): what a fee change means for existing subscribers is still open (BKZ-22).
 */
export function toPlanUpdate(original: Plan, data: PlanCreate): PlanUpdate | null {
  const changes: PlanUpdate = {};
  if (data.name !== original.name) changes.name = data.name;
  const description = data.description ?? '';
  if (description !== (original.description ?? '')) changes.description = description;
  if (data.booksPerBatch !== original.booksPerBatch) changes.booksPerBatch = data.booksPerBatch;
  if (data.monthlyFeePaise !== original.monthlyFeePaise) {
    changes.monthlyFeePaise = data.monthlyFeePaise;
  }
  if (data.depositPaise !== original.depositPaise) changes.depositPaise = data.depositPaise;

  const parsed = PlanUpdateSchema.safeParse(changes);
  return parsed.success ? parsed.data : null;
}

/** The API's VALIDATION_FAILED issues, mapped onto the form's fields. */
export function fieldErrorsFrom(issues: readonly { path: string; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const { path, message } of issues) {
    const field = fieldOf[path.split('.')[0] as keyof PlanCreate];
    if (field && !errors[field]) errors[field] = message;
  }
  return errors;
}
