/**
 * Turns the shared schemas' validation issues into plain English for the inventory forms. The
 * limits in each message come from the issue itself, so they always match @bookz/schemas.
 */

/** The parts of a Zod issue these messages read (the admin never imports zod directly). */
export interface SchemaIssue {
  code: string;
  path: readonly PropertyKey[];
  message: string;
  origin?: string;
  expected?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
}

/** How a field is named in its messages. */
export interface FieldWords {
  /** Used in "Enter …": "the title’s name". */
  what: string;
  /** For lists: "authors", "categories". */
  items?: string;
  /** For lists of typed values: "Author" gives "Author 2: …". */
  item?: string;
  /** How a too-long list is put: "Choose" for ticked boxes, "Use" (the default) otherwise. */
  verb?: string;
}

/** One message for one issue, in the words of its field. */
export function issueMessage(issue: SchemaIssue, words: FieldWords): string {
  const min = Number(issue.minimum);
  const max = Number(issue.maximum);
  switch (issue.code) {
    case 'too_small':
      if (issue.origin === 'string') {
        return min <= 1 ? `Enter ${words.what}.` : `Use at least ${min} characters.`;
      }
      if (issue.origin === 'array') {
        return min <= 1
          ? `Add at least one ${singular(words)}.`
          : `Add at least ${min} ${words.items ?? 'items'}.`;
      }
      return `Use ${min} or more.`;
    case 'too_big':
      if (issue.origin === 'string') return `Use ${max} characters or fewer.`;
      if (issue.origin === 'array') {
        return `${words.verb ?? 'Use'} at most ${max} ${words.items ?? 'items'}.`;
      }
      return `Use ${max} or less.`;
    case 'invalid_type':
      if (issue.expected === 'int' || issue.expected === 'number') return 'Use a whole number.';
      return `Enter ${words.what}.`;
    case 'invalid_value':
      return `Choose ${words.what}.`;
    case 'invalid_format':
      // The shared patterns carry their own wording ("Use a 13-digit ISBN"); Zod's defaults don't.
      return issue.message.startsWith('Invalid') ? `Check ${words.what}.` : sentence(issue.message);
    default:
      return issue.message.startsWith('Invalid') ? `Check ${words.what}.` : sentence(issue.message);
  }
}

/**
 * The first message for each field, keyed by the top-level field name. An issue inside a list
 * (path `authors.1`) is prefixed with the item's place: "Author 2: …".
 */
export function fieldErrors<F extends string>(
  issues: readonly SchemaIssue[],
  words: Record<F, FieldWords>,
): Partial<Record<F, string>> {
  const errors: Partial<Record<F, string>> = {};
  for (const issue of issues) {
    const [field, index] = issue.path;
    if (typeof field !== 'string' || !(field in words)) continue;
    const key = field as F;
    if (errors[key]) continue;
    const message = issueMessage(issue, words[key]);
    errors[key] =
      typeof index === 'number' && words[key].item
        ? `${words[key].item} ${index + 1}: ${message}`
        : message;
  }
  return errors;
}

function singular(words: FieldWords): string {
  return (words.item ?? words.items ?? 'item').toLowerCase();
}

function sentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}
