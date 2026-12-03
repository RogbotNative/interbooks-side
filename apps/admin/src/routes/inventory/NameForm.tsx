import { Button } from '@bookz/ui';
import { useEffect, useState, type FormEvent } from 'react';
import { apiErrorMessage, apiFieldErrors, isConflict } from './apiErrors';
import type { NameCheck } from './nameValues';
import { TextField } from './ui/fields';
import { focusField } from './ui/focus';
import { Notice } from './ui/Notice';

export interface NameFormProps<T extends { name: string }> {
  /** The input's id; the form's own name is `formLabel`. */
  id: string;
  /** Names the form for screen readers: "Add a category", "Rename Travel". */
  formLabel: string;
  label: string;
  hint?: string;
  submitLabel: string;
  initial?: string;
  validate: (name: string) => NameCheck<T>;
  /** Sends the checked name; throws the API's error. */
  save: (data: T) => Promise<void>;
  /** What a 409 means for this name: "There’s already a category called “Travel”." */
  conflictMessage: (name: string) => string;
  busy: boolean;
  /** Shows Cancel, and moves focus into the field when the form opens. */
  onCancel?: () => void;
}

/** A one-field form for adding or renaming a category or tag. Errors sit under the field. */
export function NameForm<T extends { name: string }>({
  id,
  formLabel,
  label,
  hint,
  submitLabel,
  initial = '',
  validate,
  save,
  conflictMessage,
  busy,
  onCancel,
}: NameFormProps<T>) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const opensInPlace = onCancel !== undefined;

  useEffect(() => {
    if (opensInPlace) focusField(id);
  }, [id, opensInPlace]);

  function showError(text: string) {
    setError(text);
    focusField(id);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    const result = validate(value);
    if (!result.ok) {
      showError(result.error);
      return;
    }
    setError(undefined);
    try {
      await save(result.data);
      setValue(initial);
    } catch (problem) {
      if (isConflict(problem)) {
        showError(conflictMessage(result.data.name));
        return;
      }
      const fieldError = apiFieldErrors(problem, ['name'] as const).name;
      if (fieldError) showError(fieldError);
      else setFormError(apiErrorMessage(problem));
    }
  }

  return (
    <form
      noValidate
      aria-label={formLabel}
      onSubmit={(event) => void submit(event)}
      className="flex max-w-xl flex-col gap-3"
    >
      {formError ? <Notice tone="error">{formError}</Notice> : null}
      <TextField
        id={id}
        label={label}
        hint={hint}
        required
        value={value}
        onChange={setValue}
        error={error}
      />
      <div className="flex flex-wrap gap-3">
        <Button label={submitLabel} type="submit" loading={busy} />
        {onCancel ? (
          <Button label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} />
        ) : null}
      </div>
    </form>
  );
}
