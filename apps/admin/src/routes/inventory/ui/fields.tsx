/**
 * Labelled form fields for the inventory screens. Each one links its hint and error to the control
 * (`aria-describedby`) and marks it `aria-invalid`, so screen readers read the problem with it.
 * TODO(BKZ-06): replace with the UI kit's Input, TextArea, Select and Checkbox once they exist.
 */
import type { HTMLInputTypeAttribute, ReactNode } from 'react';
import { controlBorder, controlClass } from './classes';

interface FieldBase {
  /** The control's id; the hint and error use `${id}-hint` and `${id}-error`. */
  id: string;
  label: string;
  /** Short help under the label, such as "One author per line". */
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

function Label({ id, label, required }: { id: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={id} className="text-body font-semibold text-ink">
      {label}
      {required ? <span className="ml-2 text-caption font-normal text-muted">Required</span> : null}
    </label>
  );
}

function Hint({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={`${id}-hint`} className="mt-1 text-caption text-muted">
      {text}
    </p>
  ) : null;
}

export function FieldError({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p
      id={`${id}-error`}
      className="mt-2 rounded-xs bg-rose-soft px-2 py-1 text-caption text-terracotta"
    >
      {text}
    </p>
  ) : null;
}

export interface TextFieldProps extends FieldBase {
  value: string;
  onChange: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  inputMode?: 'text' | 'numeric' | 'search';
  autoComplete?: string;
  placeholder?: string;
}

export function TextField({
  id,
  label,
  hint,
  error,
  required,
  disabled,
  value,
  onChange,
  type = 'text',
  inputMode,
  autoComplete = 'off',
  placeholder,
}: TextFieldProps) {
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <Hint id={id} text={hint} />
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-2 ${controlClass} ${controlBorder(Boolean(error))}`}
      />
      <FieldError id={id} text={error} />
    </div>
  );
}

export interface TextAreaFieldProps extends FieldBase {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  required,
  disabled,
  value,
  onChange,
  rows = 4,
}: TextAreaFieldProps) {
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <Hint id={id} text={hint} />
      <textarea
        id={id}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-2 py-2 ${controlClass} ${controlBorder(Boolean(error))}`}
      />
      <FieldError id={id} text={error} />
    </div>
  );
}

export interface Option {
  value: string;
  label: string;
}

export interface SelectFieldProps extends FieldBase {
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
}

export function SelectField({
  id,
  label,
  hint,
  error,
  required,
  disabled,
  value,
  onChange,
  options,
}: SelectFieldProps) {
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <Hint id={id} text={hint} />
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-2 ${controlClass} ${controlBorder(Boolean(error))}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldError id={id} text={error} />
    </div>
  );
}

export interface CheckboxGroupProps extends Omit<FieldBase, 'label' | 'required'> {
  legend: string;
  options: readonly Option[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  /** Shown instead of the boxes, e.g. while the options load. */
  status?: ReactNode;
}

/** A fieldset of checkboxes; `selected` keeps the order the boxes are listed in. */
export function CheckboxGroup({
  id,
  legend,
  hint,
  error,
  disabled,
  options,
  selected,
  onChange,
  status,
}: CheckboxGroupProps) {
  function toggle(value: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(value);
    else next.delete(value);
    // Keep ids the list no longer shows (say, a category deleted meanwhile) so nothing is lost.
    const known = options.map((option) => option.value).filter((v) => next.has(v));
    const unknown = selected.filter((v) => next.has(v) && !known.includes(v));
    onChange([...known, ...unknown]);
  }

  return (
    <fieldset
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, hint, error)}
    >
      <legend className="text-body font-semibold text-ink">{legend}</legend>
      <Hint id={id} text={hint} />
      {status ?? (
        <div className="mt-2 grid grid-cols-2 gap-x-4 lg:grid-cols-3">
          {options.map((option) => {
            const boxId = `${id}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={boxId}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-body text-ink"
              >
                <input
                  id={boxId}
                  type="checkbox"
                  className="size-5 accent-forest"
                  checked={selected.includes(option.value)}
                  disabled={disabled}
                  onChange={(event) => toggle(option.value, event.target.checked)}
                />
                {option.label}
              </label>
            );
          })}
        </div>
      )}
      <FieldError id={id} text={error} />
    </fieldset>
  );
}
