import { useListPlans } from '@bookz/api-client';
import { formatRupees, PreviewTable, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of the plans (a Super-Admin-only section). */
export function PlansPreview() {
  const query = useListPlans();

  return (
    <QueryPreview query={query} label="plans" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Plans"
          rows={page.items}
          rowKey={(plan) => plan.id}
          columns={[
            { header: 'Plan', cell: (plan) => plan.name },
            { header: 'Books per batch', numeric: true, cell: (plan) => plan.booksPerBatch },
            {
              header: 'Monthly fee',
              numeric: true,
              cell: (plan) => formatRupees(plan.monthlyFeePaise),
            },
            { header: 'Deposit', numeric: true, cell: (plan) => formatRupees(plan.depositPaise) },
            { header: 'Subscribers', numeric: true, cell: (plan) => plan.activeSubscriberCount },
            { header: 'On sale', cell: (plan) => (plan.active ? 'Yes' : 'No') },
          ]}
        />
      )}
    </QueryPreview>
  );
}
