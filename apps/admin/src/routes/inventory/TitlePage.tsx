import { useGetTitle, useUpdateTitle } from '@bookz/api-client';
import type { CopyCounts, Title } from '@bookz/schemas';
import { Link, useLocation, useParams } from 'react-router';
import { AddCopiesForm } from './AddCopiesForm';
import { BackToTitles } from './BackToTitles';
import { CopiesTable } from './CopiesTable';
import { useRefreshCatalogue } from './invalidate';
import { InventoryNav } from './InventoryNav';
import { readNavState } from './navState';
import { TitleArchiveControl } from './TitleArchiveControl';
import { TitleForm } from './TitleForm';
import { titleToForm, validateUpdate } from './titleFormValues';
import { sectionHeadingClass, textLinkClass } from './ui/classes';
import { Notice } from './ui/Notice';
import { QueryState } from './ui/QueryState';
import { TitleStatusBadge } from './ui/StatusBadge';

/** /inventory/titles/:titleId: one title's details, archive or restore, and its copies. */
export function TitlePage() {
  const { titleId = '' } = useParams();
  const title = useGetTitle(titleId);
  const { added } = readNavState(useLocation().state);

  return (
    <div>
      <InventoryNav />
      <BackToTitles />
      <QueryState
        query={title}
        label="this title"
        notFound={
          <div className="rounded-md border border-sand bg-surface px-4 py-3 text-body text-ink">
            <p className="font-bold">There’s no such title.</p>
            <p className="mt-1 text-muted">It may have been removed, or the link is wrong.</p>
            <Link to="/inventory" className={textLinkClass}>
              See all titles
            </Link>
          </div>
        }
      >
        {(data) => <TitleDetail key={data.id} title={data} added={added} />}
      </QueryState>
    </div>
  );
}

function TitleDetail({ title, added }: { title: Title; added: boolean }) {
  const update = useUpdateTitle();
  const refresh = useRefreshCatalogue();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-heading text-ink">{title.name}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <TitleStatusBadge status={title.status} />
            <p className="text-body text-muted">{countsSummary(title.copyCounts)}</p>
          </div>
        </div>
        <TitleArchiveControl title={title} />
      </div>

      {added ? <Notice tone="success">Title added. Add its copies below.</Notice> : null}

      <section aria-labelledby="title-details-heading" className="flex flex-col gap-4">
        <h2 id="title-details-heading" className={sectionHeadingClass}>
          Details
        </h2>
        <TitleForm
          initial={titleToForm(title)}
          validate={validateUpdate}
          save={async (data) => {
            await update.mutateAsync({ titleId: title.id, data });
            await refresh();
          }}
          submitLabel="Save changes"
          savedText="Changes saved."
          images={title.images}
        />
      </section>

      <section aria-labelledby="title-copies-heading" className="flex flex-col gap-4">
        <h2 id="title-copies-heading" className={sectionHeadingClass}>
          Copies
        </h2>
        {title.status === 'ACTIVE' ? (
          <AddCopiesForm titleId={title.id} />
        ) : (
          <p className="text-body text-muted">Restore the title to add copies.</p>
        )}
        <CopiesTable
          params={{ titleId: title.id }}
          caption={`Copies of ${title.name}`}
          showTitle={false}
          empty="No copies yet."
        />
      </section>
    </div>
  );
}

/** "6 copies: 3 available, 2 out with subscribers, 1 damaged" (zeros left out). */
function countsSummary(counts: CopyCounts): string {
  if (counts.total === 0) return 'No copies yet';
  const parts = [
    [counts.available, 'available'],
    [counts.reserved, 'reserved'],
    [counts.outWithSubscriber, 'out with subscribers'],
    [counts.inInspection, 'in inspection'],
    [counts.damaged, 'damaged'],
    [counts.retired, 'retired'],
  ] as const;
  const listed = parts.filter(([count]) => count > 0).map(([count, words]) => `${count} ${words}`);
  return `${counts.total} ${counts.total === 1 ? 'copy' : 'copies'}: ${listed.join(', ')}`;
}
