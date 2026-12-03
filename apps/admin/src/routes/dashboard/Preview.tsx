import { useGetDashboard } from '@bookz/api-client';
import { formatDateTime, formatRupees, QueryPreview } from '../../components/preview';
import { useCan } from '../../lib/permissions';

interface Tile {
  label: string;
  value: string;
}

/** BKZ-56 preview of the dashboard counts. Money tiles are for Super Admins only (PRODUCT.md §2). */
export function DashboardPreview() {
  const query = useGetDashboard();
  const seesMoney = useCan(['SUPER_ADMIN']);

  return (
    <QueryPreview query={query} label="dashboard counts">
      {(counts) => {
        const tiles: Tile[] = [
          { label: 'Active subscribers', value: String(counts.activeSubscribers) },
          { label: 'Waiting for approval', value: String(counts.pendingApprovals) },
          {
            label: 'Bucket lists to allocate',
            value: String(counts.bucketListsAwaitingAllocation),
          },
          { label: 'Books out', value: String(counts.booksOut) },
          { label: 'Books available', value: String(counts.booksAvailable) },
          { label: 'Replenishments waiting', value: String(counts.pendingReplenishments) },
          { label: 'Deliveries today', value: String(counts.deliveriesToday) },
          { label: 'Waiting for inspection', value: String(counts.awaitingInspection) },
        ];
        // Staff never sees money, even if a response carried it: the API leaves it out too.
        if (seesMoney && counts.failedPaymentsThisMonth !== null) {
          tiles.push({
            label: 'Failed payments this month',
            value: String(counts.failedPaymentsThisMonth),
          });
        }
        if (seesMoney && counts.revenueThisMonthPaise !== null) {
          tiles.push({
            label: 'Revenue this month',
            value: formatRupees(counts.revenueThisMonthPaise),
          });
        }

        return (
          <div className="flex flex-col gap-3">
            <ul aria-label="Dashboard counts" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {tiles.map((tile) => (
                <li key={tile.label} className="rounded-lg border border-sand bg-surface p-4">
                  <p className="text-label uppercase text-muted">{tile.label}</p>
                  <p className="mt-1 font-serif text-heading tabular-nums text-ink">{tile.value}</p>
                </li>
              ))}
            </ul>
            <p className="text-caption text-muted">As of {formatDateTime(counts.asOf)}</p>
          </div>
        );
      }}
    </QueryPreview>
  );
}
