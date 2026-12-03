import { useSearchParams } from 'react-router';

/**
 * A list's search and filters, kept in the URL (`?q=…&status=…`) so reloading the page or coming
 * back from a title keeps them. Values are raw strings; '' means "any". Check them with the
 * list's query schema before sending (see `validParam`).
 */
export function useListFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? ''])) as Record<
    K,
    string
  >;

  function set(changes: Partial<Record<K, string>>) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes) as [K, string | undefined][]) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }

  function clear() {
    set(Object.fromEntries(keys.map((key) => [key, ''])) as Record<K, string>);
  }

  return { values, set, clear, active: keys.some((key) => values[key] !== '') };
}

/**
 * A URL value checked against one field of a list's query schema
 * (`ListTitlesQuerySchema.shape.status`): the parsed value, or undefined when it is empty or
 * not valid, so a hand-edited URL never reaches the API.
 */
export function validParam<T>(
  schema: { safeParse(input: unknown): { success: true; data: T } | { success: false } },
  value: string,
): T | undefined {
  if (value === '') return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}
