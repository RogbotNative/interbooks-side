/**
 * Button — web version (admin). Styled only with token classes from @bookz/ui/theme.css.
 * The mobile version is Button.native.tsx; both share ButtonProps.
 */
import type { ButtonProps, ButtonSize, ButtonVariant } from './Button.types';

const base =
  'inline-flex items-center justify-center gap-2 font-sans select-none transition-opacity ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-forest text-white font-extrabold hover:opacity-90',
  secondary: 'bg-surface text-ink font-bold border-[1.5px] border-sand hover:bg-background',
};

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 px-4 rounded-md text-button',
  lg: 'min-h-14 px-5 rounded-lg text-button-large',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  type = 'button',
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const blocked = disabled || loading;
  const className = [
    base,
    variants[variant],
    sizes[size],
    // The design raises only the large primary call to action.
    variant === 'primary' && size === 'lg' ? 'shadow-raised' : '',
    fullWidth ? 'w-full' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={className}
      disabled={blocked}
      aria-busy={loading || undefined}
      aria-label={accessibilityLabel}
      data-testid={testID}
      onClick={() => {
        if (!blocked) onPress?.();
      }}
    >
      {loading ? <Spinner /> : null}
      <span>{label}</span>
    </button>
  );
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      data-spinner=""
      className="size-4 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
