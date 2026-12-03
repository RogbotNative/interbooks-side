import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

export interface QueryPreviewProps<T> {
  /** A generated `@bookz/api-client` hook's result. */
  query: UseQueryResult<T, unknown>;
  /** What is being loaded, in words: "subscribers". */
  label: string;
  /** Whether the data has nothing to show; the empty state replaces the content. */
  isEmpty?: (data: T) => boolean;
  children: (data: T) => ReactNode;
}

/** The loading, error and empty states every preview shares, then the preview itself. */
export function QueryPreview<T>({ query, label, isEmpty, children }: QueryPreviewProps<T>) {
  if (query.isPending) {
    return (
      <p role="status" className="text-body text-muted">
        Loading {label}…
      </p>
    );
  }
  if (query.isError) {
    return (
      <p role="alert" className="text-body text-ink">
        Couldn’t load {label}. Check that the API, or mock mode, is running, then reload the page.
      </p>
    );
  }
  if (isEmpty?.(query.data)) {
    return <p className="text-body text-muted">No {label} yet.</p>;
  }
  return <>{children(query.data)}</>;
}
