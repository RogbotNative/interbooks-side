/**
 * The loading, no-permission, error and empty states every inventory screen shares, then the
 * screen itself. Unlike the BKZ-56 QueryPreview it tells a 403 apart, offers "Try again", and
 * says when filters hide everything.
 * TODO(BKZ-06): a candidate for the UI kit once a second section needs it.
 */
import { Button } from '@bookz/ui';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { apiErrorMessage, isForbidden, isNotFound } from '../apiErrors';

export interface QueryStateProps<T> {
  /** A generated `@bookz/api-client` hook's result. */
  query: UseQueryResult<T, unknown>;
  /** What is loading, in words: "titles", "this title". */
  label: string;
  /** Whether the data has nothing to show. */
  isEmpty?: (data: T) => boolean;
  /** The empty state when no filter is on. Defaults to "No {label} yet." */
  empty?: ReactNode;
  /** A search or filter is on, so an empty answer means "nothing matches". */
  filtered?: boolean;
  onClearFilters?: () => void;
  /** For one record: shown when it doesn't exist. */
  notFound?: ReactNode;
  children: (data: T) => ReactNode;
}

export function QueryState<T>({
  query,
  label,
  isEmpty,
  empty,
  filtered = false,
  onClearFilters,
  notFound,
  children,
}: QueryStateProps<T>) {
  if (query.isPending) {
    return (
      <p role="status" className="text-body text-muted">
        Loading {label}…
      </p>
    );
  }

  if (query.isError) {
    if (isForbidden(query.error)) {
      return (
        <div role="alert" className="rounded-md bg-sand-soft px-4 py-3 text-body text-ink">
          <p className="font-bold">You don’t have permission to see {label}.</p>
          <p className="mt-1">Ask a Super Admin if you need access.</p>
        </div>
      );
    }
    if (notFound && isNotFound(query.error)) {
      return <div role="alert">{notFound}</div>;
    }
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-rose-soft px-4 py-3 text-body text-terracotta"
      >
        <div>
          <p className="font-bold">Couldn’t load {label}.</p>
          <p className="mt-1">{apiErrorMessage(query.error)}</p>
        </div>
        <Button label="Try again" variant="secondary" onPress={() => void query.refetch()} />
      </div>
    );
  }

  if (isEmpty?.(query.data)) {
    if (filtered) {
      return (
        <div className="flex flex-wrap items-center gap-4 rounded-md border border-sand bg-surface px-4 py-3">
          <p className="text-body text-muted">No {label} match your search and filters.</p>
          {onClearFilters ? (
            <Button label="Clear filters" variant="secondary" onPress={onClearFilters} />
          ) : null}
        </div>
      );
    }
    return (
      <div className="rounded-md border border-sand bg-surface px-4 py-3 text-body text-muted">
        {empty ?? `No ${label} yet.`}
      </div>
    );
  }

  return (
    <div
      aria-busy={query.isPlaceholderData || undefined}
      className={query.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}
    >
      {children(query.data)}
    </div>
  );
}
