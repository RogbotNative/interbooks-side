/**
 * Previous / Next for cursor-paged lists. Hidden when everything fits on one page.
 * TODO(BKZ-06): a candidate for the UI kit.
 */
import { Button } from '@bookz/ui';

export interface PagerProps {
  /** What is paged, in words: "Titles". */
  label: string;
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function Pager({ label, page, hasPrevious, hasNext, onPrevious, onNext }: PagerProps) {
  if (!hasPrevious && !hasNext) return null;
  return (
    <nav aria-label={`${label} pages`} className="mt-4 flex items-center justify-between gap-4">
      <Button
        label="Previous page"
        variant="secondary"
        disabled={!hasPrevious}
        onPress={onPrevious}
      />
      <p className="text-body-small text-muted" aria-live="polite">
        Page {page}
      </p>
      <Button label="Next page" variant="secondary" disabled={!hasNext} onPress={onNext} />
    </nav>
  );
}
