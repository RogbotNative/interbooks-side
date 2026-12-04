import { useListCategories, useListTags } from '@bookz/api-client';
import type { TitleImage } from '@bookz/schemas';
import { Button } from '@bookz/ui';
import { useState, type FormEvent } from 'react';
import { apiErrorMessage, apiFieldErrors } from './apiErrors';
import {
  TITLE_FIELDS,
  type TitleFormErrors,
  type TitleFormValues,
  type TitleValidation,
} from './titleFormValues';
import { panelClass } from './ui/classes';
import { CheckboxGroup, TextAreaField, TextField } from './ui/fields';
import { focusField } from './ui/focus';
import { Notice } from './ui/Notice';

export interface TitleFormProps<T> {
  /** How the form starts: empty for a new title, the saved values when editing. */
  initial: TitleFormValues;
  /** `validateCreate` or `validateUpdate` from titleFormValues.ts; `saved` is the last saved state. */
  validate: (values: TitleFormValues, saved: TitleFormValues) => TitleValidation<T>;
  /** Sends the checked data; rejects with the API's error. */
  save: (data: T) => Promise<unknown>;
  submitLabel: string;
  /** Shown after a save that stays on the page. */
  savedText?: string;
  /** The title's current images, shown read-only until BKZ-50. */
  images?: readonly TitleImage[];
}

const id = (field: string) => `title-${field}`;

/**
 * Adds or edits a title. Checked with the shared schema before anything is sent: each problem sits
 * under its field, a summary is announced, and focus moves to the first field to fix.
 */
export function TitleForm<T>({
  initial,
  validate,
  save,
  submitLabel,
  savedText,
  images = [],
}: TitleFormProps<T>) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<TitleFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const categories = useListCategories();
  const tags = useListTags();

  function set<K extends keyof TitleFormValues>(key: K, value: TitleFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
  }

  function showErrors(next: TitleFormErrors) {
    setErrors(next);
    const first = TITLE_FIELDS.find((field) => next[field]);
    if (first) focusField(id(first));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setJustSaved(false);
    const result = validate(values, saved);
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await save(result.data);
      setSaved(values);
      setJustSaved(true);
    } catch (error) {
      showErrors({ ...apiFieldErrors(error, TITLE_FIELDS), form: apiErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  const fieldErrorCount = TITLE_FIELDS.filter((field) => errors[field]).length;
  const summary =
    errors.form ??
    (fieldErrorCount === 1
      ? 'Check the highlighted field.'
      : fieldErrorCount > 1
        ? `Check the ${fieldErrorCount} highlighted fields.`
        : null);

  return (
    <form
      noValidate
      aria-label={submitLabel}
      onSubmit={(event) => void submit(event)}
      className={`${panelClass} flex flex-col gap-5`}
    >
      {summary ? <Notice tone="error">{summary}</Notice> : null}
      {justSaved && savedText ? <Notice tone="success">{savedText}</Notice> : null}

      <TextField
        id={id('name')}
        label="Name"
        required
        value={values.name}
        onChange={(value) => set('name', value)}
        error={errors.name}
      />
      <TextField
        id={id('subtitle')}
        label="Subtitle"
        value={values.subtitle}
        onChange={(value) => set('subtitle', value)}
        error={errors.subtitle}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <TextAreaField
          id={id('authors')}
          label="Authors"
          hint="One author per line"
          required
          rows={3}
          value={values.authors}
          onChange={(value) => set('authors', value)}
          error={errors.authors}
        />
        <div className="flex flex-col gap-5">
          <TextField
            id={id('publisher')}
            label="Publisher"
            required
            value={values.publisher}
            onChange={(value) => set('publisher', value)}
            error={errors.publisher}
          />
          <TextField
            id={id('edition')}
            label="Edition"
            hint="For example, First edition"
            value={values.edition}
            onChange={(value) => set('edition', value)}
            error={errors.edition}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <TextField
          id={id('isbn13')}
          label="ISBN-13"
          hint="13 digits; spaces and hyphens are fine"
          inputMode="numeric"
          value={values.isbn13}
          onChange={(value) => set('isbn13', value)}
          error={errors.isbn13}
        />
        <TextField
          id={id('publishedYear')}
          label="Year published"
          inputMode="numeric"
          value={values.publishedYear}
          onChange={(value) => set('publishedYear', value)}
          error={errors.publishedYear}
        />
        <TextField
          id={id('pageCount')}
          label="Pages"
          inputMode="numeric"
          value={values.pageCount}
          onChange={(value) => set('pageCount', value)}
          error={errors.pageCount}
        />
      </div>

      <TextAreaField
        id={id('description')}
        label="Description"
        rows={5}
        value={values.description}
        onChange={(value) => set('description', value)}
        error={errors.description}
      />

      <CheckboxGroup
        id={id('categoryIds')}
        legend="Categories"
        options={(categories.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }))}
        selected={values.categoryIds}
        onChange={(value) => set('categoryIds', value)}
        error={errors.categoryIds}
        status={optionsStatus(categories, 'categories')}
      />
      <CheckboxGroup
        id={id('tagIds')}
        legend="Tags"
        options={(tags.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }))}
        selected={values.tagIds}
        onChange={(value) => set('tagIds', value)}
        error={errors.tagIds}
        status={optionsStatus(tags, 'tags')}
      />

      <section aria-labelledby="title-images-heading">
        <h3 id="title-images-heading" className="text-body font-semibold text-ink">
          Images
        </h3>
        {images.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-3">
            {images.map((image) => (
              <li key={image.fileKey}>
                <img
                  src={image.url}
                  alt={image.alt}
                  className="h-28 w-20 rounded-cover object-cover shadow-cover"
                />
              </li>
            ))}
          </ul>
        ) : null}
        {/* TODO(BKZ-50): drop in the ImageUpload widget here; the form then sends `images`. */}
        <p className="mt-2 text-caption text-muted">
          Adding and reordering images arrives with image upload (BKZ-50). Saving here keeps the
          current images.
        </p>
      </section>

      <div>
        <Button label={submitLabel} type="submit" loading={saving} />
      </div>
    </form>
  );
}

function optionsStatus(
  query: { isPending: boolean; isError: boolean; data?: { items: unknown[] } },
  label: string,
) {
  if (query.isPending) {
    return (
      <p role="status" className="mt-2 text-body text-muted">
        Loading {label}…
      </p>
    );
  }
  if (query.isError) {
    return (
      <p className="mt-2 text-body text-muted">Couldn’t load {label}. The rest still saves.</p>
    );
  }
  if (query.data?.items.length === 0) {
    return <p className="mt-2 text-body text-muted">No {label} yet.</p>;
  }
  return undefined;
}
