/**
 * Class lists for the batches section, from @bookz/ui tokens only (text colours from `textPairs`).
 * TODO(BKZ-06): replace with the UI kit's components once they exist; candidates to share.
 */

/** Focus ring every control in this section uses. */
export const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest';

/** A text link that is still a 44 px tap target (forest on cream or stone). */
export const textLinkClass =
  'inline-flex min-h-11 items-center rounded-xs font-bold text-forest underline ' +
  `underline-offset-2 hover:no-underline ${focusRing}`;

/**
 * A native button that looks like the secondary `Button` from @bookz/ui (44 px), for the places
 * that need aria-expanded or aria-controls, which `Button` doesn't take yet.
 */
export const secondaryButtonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border-[1.5px] border-sand ' +
  'bg-surface px-4 font-sans text-button font-bold text-ink select-none hover:bg-background ' +
  `disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

/** Text inputs and selects (ink on cream, 44 px tall). */
export const fieldClass =
  'min-h-11 rounded-md border-[1.5px] border-sand bg-surface px-3 text-body text-ink ' + focusRing;

/** The small uppercase label above a field (muted on stone). */
export const fieldLabelClass = 'text-label uppercase text-muted';

/** A panel on the page (cream card with a sand border). */
export const panelClass = 'rounded-xl border border-sand bg-surface p-6';
