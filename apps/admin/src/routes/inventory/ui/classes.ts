/**
 * Class lists for the inventory screens, from @bookz/ui tokens only.
 * TODO(BKZ-06): the UI kit's Input, Select, Checkbox and link styles replace these. Candidates to
 * share once a second section needs them.
 */

const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest';

/** Text inputs, text areas and selects: 44 px tall, cream fill, sand border. */
export const controlClass =
  'block min-h-11 w-full rounded-md border-[1.5px] bg-surface px-3 text-body text-ink ' +
  `disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

/** The border colour of a control: terracotta when it has an error. */
export function controlBorder(invalid: boolean): string {
  return invalid ? 'border-terracotta' : 'border-sand';
}

/** A link that looks like the primary Button (44 px tall). */
export const primaryLinkClass =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-forest px-4 font-sans ' +
  `text-button font-extrabold text-white hover:opacity-90 ${focusRing}`;

/** An inline text link in forest, still 44 px tall to tap. */
export const textLinkClass =
  'inline-flex min-h-11 items-center font-semibold text-forest underline-offset-4 ' +
  `hover:underline ${focusRing}`;

/** A cream card on the stone page. */
export const panelClass = 'rounded-xl border border-sand bg-surface p-6';

/** Section headings inside a page (the page's own title is the header's h1). */
export const sectionHeadingClass = 'font-serif text-subheading text-ink';
