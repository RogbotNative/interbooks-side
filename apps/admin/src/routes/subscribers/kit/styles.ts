/**
 * Class lists for the subscribers and plans screens, from @bookz/ui tokens only. Text colours
 * stay inside `textPairs` (4.5:1 or better).
 * TODO(BKZ-06): replace with the UI kit's components; candidates to share from components/.
 */

/** A card on the page: cream on stone, with a sand border. */
export const panelClass = 'rounded-xl border border-sand bg-surface p-6';

/** The 44 px text input, select and textarea look. */
export const inputClass =
  'w-full rounded-md border-[1.5px] bg-surface px-3 font-sans text-body text-ink ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/** A text link with a 44 px tap target: forest on cream or stone. */
export const textLinkClass =
  'inline-flex min-h-11 items-center font-bold text-forest underline underline-offset-2 ' +
  'hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-forest';

/** A link that looks like the primary Button (44 px tall). */
export const primaryLinkClass =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-4 font-sans ' +
  'text-button font-extrabold text-white hover:opacity-90 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest';
