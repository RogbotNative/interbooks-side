import { useAddCopies } from '@bookz/api-client';
import { Button } from '@bookz/ui';
import { useState, type FormEvent } from 'react';
import {
  ADD_COPIES_FIELDS,
  describeCodes,
  emptyAddCopies,
  validateAddCopies,
  type AddCopiesErrors,
  type AddCopiesValues,
} from './addCopiesValues';
import { apiErrorMessage, apiFieldErrors } from './apiErrors';
import { useRefreshCatalogue } from './invalidate';
import { conditionLabels, copyConditions } from './labels';
import { panelClass } from './ui/classes';
import { SelectField, TextAreaField, TextField } from './ui/fields';
import { focusField } from './ui/focus';
import { Notice } from './ui/Notice';

const id = (field: string) => `add-copies-${field}`;

/** Adds new copies of a title; the API gives each the next BKZ code and makes it Available. */
export function AddCopiesForm({ titleId }: { titleId: string }) {
  const add = useAddCopies();
  const refresh = useRefreshCatalogue();
  const [values, setValues] = useState(emptyAddCopies);
  const [errors, setErrors] = useState<AddCopiesErrors>({});
  const [added, setAdded] = useState<string | null>(null);

  function set<K extends keyof AddCopiesValues>(key: K, value: AddCopiesValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function showErrors(next: AddCopiesErrors) {
    setErrors(next);
    const first = ADD_COPIES_FIELDS.find((field) => next[field]);
    if (first) focusField(id(first));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdded(null);
    const result = validateAddCopies(values);
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    setErrors({});
    try {
      const { items } = await add.mutateAsync({ titleId, data: result.data });
      const codes = items.map((copy) => copy.code);
      setAdded(
        `Added ${codes.length} ${codes.length === 1 ? 'copy' : 'copies'}: ${describeCodes(codes)}.`,
      );
      setValues(emptyAddCopies);
      await refresh();
    } catch (error) {
      showErrors({ ...apiFieldErrors(error, ADD_COPIES_FIELDS), form: apiErrorMessage(error) });
    }
  }

  return (
    <form
      noValidate
      aria-label="Add copies"
      onSubmit={(event) => void submit(event)}
      className={`${panelClass} flex flex-col gap-5`}
    >
      {errors.form ? <Notice tone="error">{errors.form}</Notice> : null}
      {added ? <Notice tone="success">{added}</Notice> : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <TextField
          id={id('count')}
          label="How many"
          hint="1 to 50"
          inputMode="numeric"
          required
          value={values.count}
          onChange={(value) => set('count', value)}
          error={errors.count}
        />
        <SelectField
          id={id('condition')}
          label="Condition"
          required
          value={values.condition}
          onChange={(value) => set('condition', value)}
          error={errors.condition}
          options={[
            { value: '', label: 'Choose a condition' },
            ...copyConditions.map((c) => ({ value: c, label: conditionLabels[c] })),
          ]}
        />
        <TextField
          id={id('acquiredOn')}
          label="Acquired on"
          hint="Leave empty for today"
          type="date"
          value={values.acquiredOn}
          onChange={(value) => set('acquiredOn', value)}
          error={errors.acquiredOn}
        />
      </div>
      <TextAreaField
        id={id('notes')}
        label="Notes"
        hint="Where they came from, anything to know about them"
        rows={2}
        value={values.notes}
        onChange={(value) => set('notes', value)}
        error={errors.notes}
      />
      <div>
        <Button label="Add copies" type="submit" loading={add.isPending} />
      </div>
    </form>
  );
}
