import { ListCopiesQuerySchema, ListTitlesQuerySchema } from '@bookz/schemas';
import { issueMessage } from './zodMessages';

function problem(
  schema: typeof ListTitlesQuerySchema.shape.q | typeof ListCopiesQuerySchema.shape.q,
  text: string,
): string | undefined {
  const result = schema.safeParse(text);
  return result.success
    ? undefined
    : issueMessage(result.error.issues[0]!, { what: 'something to search for' });
}

/** Why the titles search can't run ("Use 100 characters or fewer."), from the contract's rule. */
export function titleSearchProblem(text: string): string | undefined {
  return problem(ListTitlesQuerySchema.shape.q, text);
}

/** The same for the copies search. */
export function copySearchProblem(text: string): string | undefined {
  return problem(ListCopiesQuerySchema.shape.q, text);
}
