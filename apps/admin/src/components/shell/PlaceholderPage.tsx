import type { ComponentType } from 'react';
import { cardClass } from './styles';

export interface PlaceholderPageProps {
  /** What the finished page will do, in one sentence. */
  summary: string;
  /** The task card that builds it, such as "BKZ-15". Leave out when no card exists yet. */
  card?: string;
  /**
   * Read-only demo data shown under the placeholder until the card lands (BKZ-56). The card
   * deletes the section's Preview.tsx along with the placeholder.
   */
  preview?: ComponentType;
}

/** Stands in for a section until its task card replaces it with the real screen. */
export function PlaceholderPage({ summary, card, preview: Preview }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="placeholder-title" className={cardClass}>
        <p className="text-label uppercase text-muted">
          {card ? `Coming in ${card}` : 'Not scheduled yet'}
        </p>
        <h2 id="placeholder-title" className="mt-2 font-serif text-subheading text-ink">
          This page is being built
        </h2>
        <p className="mt-2 text-body text-muted">{summary}</p>
      </section>

      {Preview ? (
        <section aria-labelledby="preview-title" className="flex flex-col gap-4">
          <div>
            <h2 id="preview-title" className="font-serif text-subheading text-ink">
              Preview
            </h2>
            <p className="mt-1 text-body text-muted">
              Read-only demo data.{' '}
              {card
                ? `Filters and actions arrive with ${card}.`
                : 'Filters and actions arrive with the real page.'}
            </p>
          </div>
          <Preview />
        </section>
      ) : null}
    </div>
  );
}
