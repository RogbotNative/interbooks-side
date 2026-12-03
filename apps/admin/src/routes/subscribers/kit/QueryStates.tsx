import { Button } from '@bookz/ui';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { isForbidden, isNotFound } from './apiError';

export interface QueryStatesProps<T> {
  /** A generated `@bookz/api-client` query hook's result. */
  query: UseQueryResult<T, unknown>;
  /** What is being loaded, in words: "subscribers". */
  label: string;
  /** Shown for a 404 instead of the general error. */
  notFound?: ReactNode;
  /** Whether the data has nothing to show; `empty` then replaces the content. */
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}

/**
 * The loading, error, no-permission, not-found and empty states every screen here needs, then
 * the screen itself. TODO(BKZ-06): candidate to share from components/ (QueryPreview's sibling).
 */
export function QueryStates<T>({
  query,
  label,
  notFound,
  isEmpty,
  empty,
  children,
}: QueryStatesProps<T>) {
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
        <div role="alert" className="flex flex-col gap-1">
          <p className="font-bold text-body text-ink">You don’t have access to {label}</p>
          <p className="text-body text-muted">
            Your role can’t see this. If you need it for your work, ask a Super Admin.
          </p>
        </div>
      );
    }
    if (isNotFound(query.error) && notFound) {
      return (
        <p role="alert" className="text-body text-ink">
          {notFound}
        </p>
      );
    }
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-body text-ink">
          Couldn’t load {label}. Check that the API, or mock mode, is running, then try again.
        </p>
        <Button label="Try again" variant="secondary" onPress={() => void query.refetch()} />
      </div>
    );
  }
  if (isEmpty?.(query.data)) {
    return <div className="text-body text-muted">{empty ?? `No ${label} yet.`}</div>;
  }
  return <>{children(query.data)}</>;
}
