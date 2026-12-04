import type { PlanCreate } from '@bookz/api-client';
import { BOOKS_PER_BATCH_MAX, BOOKS_PER_BATCH_MIN } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Notice, TextArea, TextField } from '../subscribers/kit';
import { secondaryLinkClass } from '../../components/shell/styles';
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  PLAN_FIELDS,
  toPlanCreate,
  type FieldErrors,
  type PlanField,
  type PlanFormValues,
} from './planValues';

/** What the page reports back when saving fails: a message and any field problems. */
export interface SaveFailure {
  message: string;
  fields: FieldErrors;
}

/**
 * The plan form, for creating and editing. Rupees are typed in and become integer paise
 * (money.ts); every rule comes from PlanCreateSchema, and nothing is sent until it passes.
 */
export function PlanForm({
  initial,
  submitLabel,
  onSave,
}: {
  initial: PlanFormValues;
  submitLabel: string;
  /** Saves the plan; resolves to null on success (the page moves on) or to what went wrong. */
  onSave: (data: PlanCreate) => Promise<SaveFailure | null>;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const booksRef = useRef<HTMLInputElement>(null);
  const feeRef = useRef<HTMLInputElement>(null);
  const depositRef = useRef<HTMLInputElement>(null);

  function focusFirst(problems: FieldErrors) {
    const first = PLAN_FIELDS.find((field) => problems[field]);
    const target = {
      name: nameRef,
      description: descriptionRef,
      booksPerBatch: booksRef,
      monthlyFee: feeRef,
      deposit: depositRef,
    };
    if (first) target[first].current?.focus();
  }

  function set(field: PlanField) {
    return (value: string) => setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setMessage(null);
    const checked = toPlanCreate(values);
    if (!checked.ok) {
      const count = Object.keys(checked.errors).length;
      setErrors(checked.errors);
      setMessage(`Check the ${count === 1 ? 'field' : `${count} fields`} marked below.`);
      focusFirst(checked.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    const failure = await onSave(checked.data);
    if (failure) {
      setSaving(false);
      setErrors(failure.fields);
      setMessage(failure.message);
      focusFirst(failure.fields);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex max-w-xl flex-col gap-5"
    >
      {message ? <Notice tone="error">{message}</Notice> : null}
      <TextField
        label="Plan name"
        hint={`Up to ${NAME_MAX} characters. Subscribers see it when they choose a plan.`}
        value={values.name}
        onChange={set('name')}
        error={errors.name}
        inputRef={nameRef}
      />
      <TextArea
        label="Description (optional)"
        hint={`Up to ${DESCRIPTION_MAX} characters.`}
        value={values.description}
        onChange={set('description')}
        error={errors.description}
        inputRef={descriptionRef}
      />
      <TextField
        label="Books per batch"
        hint={`A whole number from ${BOOKS_PER_BATCH_MIN} to ${BOOKS_PER_BATCH_MAX}.`}
        inputMode="numeric"
        value={values.booksPerBatch}
        onChange={set('booksPerBatch')}
        error={errors.booksPerBatch}
        inputRef={booksRef}
      />
      {/* TODO(DECISION-10): fees are still open; above ₹15,000 a month, UPI AutoPay renewals
          need the customer's approval each time. No warning until the client decides. */}
      <TextField
        label="Monthly fee in rupees"
        hint="Like 1499 or 1499.50."
        prefix="₹"
        inputMode="decimal"
        value={values.monthlyFee}
        onChange={set('monthlyFee')}
        error={errors.monthlyFee}
        inputRef={feeRef}
      />
      {/* TODO(DECISION-07): the deposit and damage-fee policy is still pending with the client. */}
      <TextField
        label="Deposit in rupees"
        hint="Refundable, charged once with the first payment. Enter 0 for no deposit."
        prefix="₹"
        inputMode="decimal"
        value={values.deposit}
        onChange={set('deposit')}
        error={errors.deposit}
        inputRef={depositRef}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" label={submitLabel} loading={saving} />
        <Link to="/plans" className={secondaryLinkClass}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
