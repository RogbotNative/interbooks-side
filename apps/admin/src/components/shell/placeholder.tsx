import type { ComponentType } from 'react';
import { PlaceholderPage, type PlaceholderPageProps } from './PlaceholderPage';

/**
 * A stand-in page for a section's route.tsx: `Component: placeholder({ card, summary })`.
 * The section's task card swaps it for the real screen.
 */
export function placeholder(props: PlaceholderPageProps): ComponentType {
  return function SectionPlaceholder() {
    return <PlaceholderPage {...props} />;
  };
}
