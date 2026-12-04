/**
 * A list's search box: type, then Search (or Enter). Checked before it is applied, so a search the
 * API would refuse shows a message instead. TODO(BKZ-06): a candidate for the UI kit.
 */
import { Button } from '@bookz/ui';
import { useState, type FormEvent } from 'react';
import { controlBorder, controlClass } from './classes';
import { FieldError } from './fields';
import { focusField } from './focus';

export interface SearchFormProps {
  id: string;
  label: string;
  hint: string;
  /** The search in use now (from the URL). */
  value: string;
  /** Called with the trimmed text; '' clears the search. */
  onSearch: (text: string) => void;
  /** A message when the text can't be searched for, otherwise undefined. */
  check: (text: string) => string | undefined;
}

export function SearchForm({ id, label, hint, value, onSearch, check }: SearchFormProps) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | undefined>();
  const [applied, setApplied] = useState(value);

  // Follow the search when it changes from outside, such as "Clear filters".
  if (applied !== value) {
    setApplied(value);
    setText(value);
    setError(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = text.trim() === '' ? undefined : check(text);
    setError(problem);
    if (problem) {
      focusField(id);
      return;
    }
    onSearch(text.trim());
  }

  return (
    <form role="search" aria-label={label} noValidate onSubmit={submit} className="min-w-72 flex-1">
      <label htmlFor={id} className="text-body font-semibold text-ink">
        {label}
      </label>
      <p id={`${id}-hint`} className="mt-1 text-caption text-muted">
        {hint}
      </p>
      <div className="mt-2 flex gap-3">
        <input
          id={id}
          type="search"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          className={`${controlClass} ${controlBorder(Boolean(error))}`}
        />
        <Button label="Search" type="submit" />
      </div>
      <FieldError id={id} text={error} />
    </form>
  );
}
