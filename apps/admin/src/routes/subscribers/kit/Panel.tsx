import { useId, type ReactNode } from 'react';
import { panelClass } from './styles';

/** A titled card section. TODO(BKZ-06): the UI kit's Card. */
export function Panel({
  title,
  actions,
  children,
}: {
  title: string;
  /** Shown at the right of the title, e.g. a link. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`${panelClass} flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={id} className="font-serif text-heading text-ink">
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Label and value pairs, as a description list. */
export function Facts({ items }: { items: readonly [label: string, value: ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(10rem,auto)_1fr] gap-x-6 gap-y-2 text-body">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted">{label}</dt>
          <dd className="text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
