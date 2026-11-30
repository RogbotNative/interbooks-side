/** Props shared by the web (Button.tsx) and mobile (Button.native.tsx) versions. */

export type ButtonVariant = 'primary' | 'secondary';

/** `md` is the compact 44 px button; `lg` is the 56 px main call to action. */
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps {
  /** Visible text; also the accessible name unless accessibilityLabel is set. */
  label: string;
  /** Called on click (web) or press (mobile). Never called while disabled or loading. */
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** Shows a spinner, blocks presses and tells screen readers the button is busy. */
  loading?: boolean;
  /** Stretch to the width of the container. */
  fullWidth?: boolean;
  /** Web only: the HTML button type. Use "submit" inside forms. */
  type?: 'button' | 'submit';
  /** Accessible name when the visible label isn't enough. */
  accessibilityLabel?: string;
  testID?: string;
}

/** Minimum heights in px, measured from the design. */
export const buttonHeights: Record<ButtonSize, number> = {
  md: 44,
  lg: 56,
};
