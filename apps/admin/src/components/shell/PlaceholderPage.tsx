import { cardClass } from './styles';

export interface PlaceholderPageProps {
  /** What the finished page will do, in one sentence. */
  summary: string;
  /** The task card that builds it, such as "BKZ-15". Leave out when no card exists yet. */
  card?: string;
}

/** Stands in for a section until its task card replaces it with the real screen. */
export function PlaceholderPage({ summary, card }: PlaceholderPageProps) {
  return (
    <section aria-labelledby="placeholder-title" className={cardClass}>
      <p className="text-label uppercase text-muted">
        {card ? `Coming in ${card}` : 'Not scheduled yet'}
      </p>
      <h2 id="placeholder-title" className="mt-2 font-serif text-subheading text-ink">
        This page is being built
      </h2>
      <p className="mt-2 text-body text-muted">{summary}</p>
    </section>
  );
}
