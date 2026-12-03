import { Button } from '@bookz/ui';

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
