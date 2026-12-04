import { useListPlans } from '@bookz/api-client';
import { Link, useLocation } from 'react-router';
import { formatRupees, PreviewTable } from '../../components/preview';
import {
  Notice,
  primaryLinkClass,
  QueryStates,
  StatusBadge,
  textLinkClass,
} from '../subscribers/kit';
import { savedNotice } from './notice';

/** /plans (Super Admin only): every plan, with its fee and deposit shown from integer paise. */
export function PlansPage() {
  const query = useListPlans();
  const notice = savedNotice(useLocation().state);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-serif text-title text-ink">Plans</h2>
          <p className="text-body text-muted">
            What subscribers can choose: books per batch, monthly fee and deposit.
          </p>
        </div>
        <Link to="/plans/new" className={primaryLinkClass}>
          New plan
        </Link>
      </div>
      {notice ? <Notice tone="success">{notice}</Notice> : null}
      <QueryStates
        query={query}
        label="plans"
        isEmpty={(list) => list.items.length === 0}
        empty="No plans yet. Create the first one with New plan."
      >
        {(list) => (
          <PreviewTable
            caption="All plans"
            rows={list.items}
            rowKey={(plan) => plan.id}
            columns={[
              { header: 'Plan', cell: (plan) => plan.name },
              { header: 'Books per batch', numeric: true, cell: (plan) => plan.booksPerBatch },
              {
                header: 'Monthly fee',
                numeric: true,
                cell: (plan) => formatRupees(plan.monthlyFeePaise),
              },
              {
                header: 'Deposit',
                numeric: true,
                cell: (plan) =>
                  plan.depositPaise === 0 ? 'No deposit' : formatRupees(plan.depositPaise),
              },
              {
                header: 'Subscribers',
                numeric: true,
                cell: (plan) => plan.activeSubscriberCount,
              },
              {
                header: 'On sale',
                cell: (plan) =>
                  plan.active ? (
                    <StatusBadge tone="success">On sale</StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">Not on sale</StatusBadge>
                  ),
              },
              {
                header: 'Edit',
                cell: (plan) => (
                  <Link
                    to={`/plans/${plan.id}`}
                    aria-label={`Edit ${plan.name}`}
                    className={textLinkClass}
                  >
                    Edit
                  </Link>
                ),
              },
            ]}
          />
        )}
      </QueryStates>
    </div>
  );
}
