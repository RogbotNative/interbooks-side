import { useListPayments } from '@bookz/api-client';
import {
  formatDateTime,
  formatRupees,
  humanize,
  PreviewTable,
  QueryPreview,
} from '../../components/preview';

/** BKZ-56 preview of payments (a Super-Admin-only section: Staff never sees payments). */
export function PaymentsPreview() {
  const query = useListPayments();

  return (
    <QueryPreview query={query} label="payments" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Payments"
          rows={page.items}
          rowKey={(payment) => payment.id}
          more={page.nextCursor !== null}
          columns={[
            { header: 'Subscriber', cell: (p) => p.subscriber.name },
            { header: 'Kind', cell: (p) => humanize(p.kind) },
            { header: 'Status', cell: (p) => humanize(p.status) },
            { header: 'Amount', numeric: true, cell: (p) => formatRupees(p.amountPaise) },
            {
              header: 'Refunded',
              numeric: true,
              cell: (p) => (p.refundedPaise > 0 ? formatRupees(p.refundedPaise) : '—'),
            },
            { header: 'Paid', cell: (p) => formatDateTime(p.paidAt) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
