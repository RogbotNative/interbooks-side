import { useListCopies } from '@bookz/api-client';
import { formatDate, humanize } from '../../components/preview';
import type { PickedCopy } from './allocationDraft';
import { CONDITION_ORDER, isOfferable, PICKER_LIMIT } from './copyOffer';
import { secondaryButtonClass } from './ui/classes';
import { QueryState } from './ui/QueryState';

/**
 * The copies staff may choose for one title: AVAILABLE ones, best condition first, leaving out
 * copies already in this batch and copies the API said were taken. Choosing one changes only the
 * draft; nothing is reserved until the batch is confirmed.
 */
export function CopyPicker({
  id,
  titleId,
  titleName,
  exclude,
  onPick,
  onClose,
}: {
  id: string;
  titleId: string;
  titleName: string;
  exclude: ReadonlySet<string>;
  onPick: (copy: PickedCopy) => void;
  onClose: () => void;
}) {
  const copies = useListCopies({ titleId, status: 'AVAILABLE', limit: PICKER_LIMIT });

  return (
    <section
      id={id}
      aria-label={`Available copies of ${titleName}`}
      className="mt-4 flex flex-col gap-3 rounded-lg border border-sand bg-background p-4"
    >
      <p className="text-body-small text-muted">
        Available copies of {titleName}, best condition first.
      </p>
      <QueryState query={copies} label={`available copies of ${titleName}`}>
        {(page) => {
          const offer = page.items
            .filter((copy) => isOfferable(copy, titleId, exclude))
            .sort((a, b) => CONDITION_ORDER[a.condition] - CONDITION_ORDER[b.condition]);
          if (offer.length === 0) {
            return (
              <p className="text-body text-ink">No other available copy of this title right now.</p>
            );
          }
          return (
            <>
              <ul className="flex flex-wrap gap-2">
                {offer.map((copy) => (
                  <li key={copy.id}>
                    <button
                      type="button"
                      className={secondaryButtonClass}
                      onClick={() =>
                        onPick({ id: copy.id, code: copy.code, condition: copy.condition })
                      }
                    >
                      Use {copy.code} · {humanize(copy.condition)}
                      <span className="sr-only">, acquired {formatDate(copy.acquiredOn)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {page.nextCursor !== null ? (
                <p className="text-body-small text-muted">
                  Showing the first {page.items.length} copies.
                </p>
              ) : null}
            </>
          );
        }}
      </QueryState>
      <div>
        <button type="button" className={secondaryButtonClass} onClick={onClose}>
          Close the list
        </button>
      </div>
    </section>
  );
}
