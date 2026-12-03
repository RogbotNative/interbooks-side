import { Button } from '@bookz/ui';
import { useId, useState, type FormEvent } from 'react';
import { SEARCH_MAX, searchTerm } from './search';
import { fieldClass, fieldLabelClass } from './ui/classes';

/**
 * A labelled search box that applies on submit, with Clear when a search is active.
 * TODO(BKZ-06): candidate to share with the other sections.
 */
export function SearchForm({
  label,
  value,
  onSearch,
}: {
  label: string;
  value: string | undefined;
  onSearch: (q: string | undefined) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(searchTerm(draft));
  }

  return (
    <form role="search" onSubmit={submit} className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className={fieldLabelClass}>
          {label}
        </label>
        <input
          id={id}
          type="search"
          value={draft}
          maxLength={SEARCH_MAX}
          onChange={(event) => setDraft(event.target.value)}
          className={`${fieldClass} w-72`}
        />
      </div>
      <Button label="Search" variant="secondary" type="submit" />
      {value ? (
        <Button
          label="Clear search"
          variant="secondary"
          onPress={() => {
            setDraft('');
            onSearch(undefined);
          }}
        />
      ) : null}
    </form>
  );
}
