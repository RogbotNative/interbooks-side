import { useId, type ReactNode, type Ref } from 'react';
import { inputClass } from './styles';

/**
 * Labelled form fields: a visible label, an optional hint and an error, both tied to the control
 * with aria-describedby, and aria-invalid while the error shows.
 * TODO(BKZ-06): replace with the UI kit's Input, TextArea and Select.
 */

interface FieldFrameProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

function useFieldIds(error: string | null | undefined, hint: ReactNode) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');
  return { id, hintId, errorId, describedBy: describedBy || undefined };
}

function FieldFrame({
  id,
  hintId,
  errorId,
  label,
  hint,
  error,
  children,
}: FieldFrameProps & { id: string; hintId: string; errorId: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-small font-bold text-ink">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-body-small text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p
          id={errorId}
          className="self-start rounded-sm bg-rose-soft px-2 py-1 text-body-small font-bold text-terracotta"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

function borderFor(error: string | null | undefined) {
  return error ? 'border-terracotta' : 'border-sand';
}

export interface TextFieldProps extends FieldFrameProps {
  value: string;
  onChange: (value: string) => void;
  name?: string;
  inputMode?: 'text' | 'decimal' | 'numeric' | 'search';
  type?: 'text' | 'search';
  autoComplete?: string;
  /** Shown before the input, inside the box (e.g. "₹"). Decorative: say it in the label too. */
  prefix?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

export function TextField({
  label,
  hint,
  error,
  value,
  onChange,
  name,
  inputMode,
  type = 'text',
  autoComplete = 'off',
  prefix,
  disabled,
  inputRef,
}: TextFieldProps) {
  const ids = useFieldIds(error, hint);
  const input = (
    <input
      ref={inputRef}
      id={ids.id}
      name={name}
      type={type}
      inputMode={inputMode}
      autoComplete={autoComplete}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      aria-invalid={error ? true : undefined}
      aria-describedby={ids.describedBy}
      className={`min-h-11 ${inputClass} ${borderFor(error)} ${prefix ? 'pl-8' : ''}`}
    />
  );
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error}>
      {prefix ? (
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-body text-muted"
          >
            {prefix}
          </span>
          {input}
        </div>
      ) : (
        input
      )}
    </FieldFrame>
  );
}

export interface TextAreaProps extends FieldFrameProps {
  value: string;
  onChange: (value: string) => void;
  name?: string;
  rows?: number;
  disabled?: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
}

export function TextArea({
  label,
  hint,
  error,
  value,
  onChange,
  name,
  rows = 3,
  disabled,
  inputRef,
}: TextAreaProps) {
  const ids = useFieldIds(error, hint);
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error}>
      <textarea
        ref={inputRef}
        id={ids.id}
        name={name}
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        className={`min-h-11 py-2 ${inputClass} ${borderFor(error)}`}
      />
    </FieldFrame>
  );
}

export interface SelectFieldProps extends FieldFrameProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  name?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLSelectElement>;
}

export function SelectField({
  label,
  hint,
  error,
  value,
  onChange,
  options,
  name,
  disabled,
  inputRef,
}: SelectFieldProps) {
  const ids = useFieldIds(error, hint);
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error}>
      <select
        ref={inputRef}
        id={ids.id}
        name={name}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        className={`min-h-11 ${inputClass} ${borderFor(error)}`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}
