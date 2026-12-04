import { Button } from '@bookz/ui';

/** Previous and Next buttons for useCursorPages. TODO(BKZ-06): the UI kit's pager. */
export function Pager({
  page,
  nextCursor,
  onNext,
  onPrevious,
  label,
}: {
  page: number;
  nextCursor: string | null;
  onNext: (cursor: string) => void;
  onPrevious: () => void;
  /** What is paged, for screen readers: "Subscriber pages". */
  label: string;
}) {
  if (page === 1 && nextCursor === null) return null;
  return (
    <nav aria-label={label} className="flex items-center gap-3">
      <Button
        label="Previous page"
        variant="secondary"
        disabled={page === 1}
        onPress={onPrevious}
      />
      <span className="text-body text-muted">Page {page}</span>
      <Button
        label="Next page"
        variant="secondary"
        disabled={nextCursor === null}
        onPress={() => {
          if (nextCursor !== null) onNext(nextCursor);
        }}
      />
    </nav>
  );
}
