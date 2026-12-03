import { Button } from '@bookz/ui';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { isForbidden, isNotFound } from '../errors';
import { Notice } from './Notice';

/** The no-permission state: the API refused this role (403), whatever the sidebar showed. */
export function NoPermission({ what }: { what: string }) {
  return (
    <Notice tone="error" title="You don’t have access to this" announce="alert">
      Your role can’t see {what}. If you need it for your work, ask a Super Admin.
    </Notice>
  );
}

export interface QueryStateProps<T> {
  /** A generated `@bookz/api-client` hook's result. */
  query: UseQueryResult<T, unknown>;
  /** What is being loaded, in words: "batches". */
  label: string;
  /** Whether the data has nothing to show. */
  isEmpty?: (data: T) => boolean;
  /** Shown instead of the content when `isEmpty` says so. */
  empty?: ReactNode;
  /** Shown when the API answers 404. */
  notFound?: ReactNode;
  children: (data: T) => ReactNode;
}

/**
 * The loading, error, no-permission, not-found and empty states every page in this section shares.
 * Data already on screen stays there while a refetch runs.
 * TODO(BKZ-06): candidate to share with the other sections.
 */
export function QueryState<T>({
  query,
  label,
  isEmpty,
  empty,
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
  if (query.isError && query.data === undefined) {
    if (isForbidden(query.error)) return <NoPermission what={label} />;
    if (isNotFound(query.error) && notFound) {
      return (
        <Notice tone="error" title="Not found" announce="alert">
          {notFound}
        </Notice>
      );
    }
    return (
      <Notice tone="error" title={`Couldn’t load ${label}`} announce="alert">
        <p>Check that the API, or mock mode, is running, then try again.</p>
        <div className="mt-3">
          <Button label="Try again" variant="secondary" onPress={() => void query.refetch()} />
        </div>
      </Notice>
    );
  }
  const data = query.data as T;
  if (isEmpty?.(data)) {
    return <p className="text-body text-muted">{empty ?? `No ${label}.`}</p>;
  }
  return <>{children(data)}</>;
}
