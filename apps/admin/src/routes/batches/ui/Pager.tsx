import { Button } from '@bookz/ui';
import { useState } from 'react';

/**
 * Cursor paging for the generated list hooks: a stack of the cursors that led to each page.
 * It starts again at page 1 whenever `resetKey` changes (a new filter or search).
 */
export function useCursorPages(resetKey: string) {
  const [state, setState] = useState<{ key: string; cursors: (string | undefined)[] }>({
    key: resetKey,
    cursors: [undefined],
  });
  const cursors = state.key === resetKey ? state.cursors : [undefined];
  return {
    cursor: cursors[cursors.length - 1],
    page: cursors.length,
    next: (nextCursor: string) => setState({ key: resetKey, cursors: [...cursors, nextCursor] }),
    previous: () => setState({ key: resetKey, cursors: cursors.slice(0, -1) }),
  };
}

/**
 * Previous and next page buttons. TODO(BKZ-06): candidate to share with the other sections.
 */
export function Pager({
  label,
  page,
  nextCursor,
  busy,
  onPrevious,
  onNext,
}: {
  /** What is paged, for the navigation's name: "Bucket lists". */
  label: string;
  page: number;
  /** The API's next-page cursor; null on the last page. */
  nextCursor: string | null;
  /** A page is loading: hold both buttons until it arrives. */
  busy: boolean;
  onPrevious: () => void;
  onNext: (cursor: string) => void;
}) {
  if (page === 1 && nextCursor === null) return null;
  return (
    <nav aria-label={`${label} pages`} className="flex items-center gap-3">
      <Button
        label="Previous page"
        variant="secondary"
        disabled={busy || page === 1}
        onPress={onPrevious}
      />
      <span className="text-body-small text-muted">Page {page}</span>
      <Button
        label="Next page"
        variant="secondary"
        disabled={busy || nextCursor === null}
        onPress={() => {
          if (nextCursor !== null) onNext(nextCursor);
        }}
      />
    </nav>
  );
}
