import { useListStaff } from '@bookz/api-client';
import { formatDateTime, PreviewTable, QueryPreview } from '../../components/preview';
import { roleLabels } from '../../lib/auth/roles';

/** BKZ-56 preview of the admin accounts (a Super-Admin-only section). */
export function StaffPreview() {
  const query = useListStaff();

  return (
    <QueryPreview query={query} label="admin accounts" isEmpty={(page) => page.items.length === 0}>
      {(page) => (
        <PreviewTable
          caption="Admin accounts"
          rows={page.items}
          rowKey={(member) => member.id}
          columns={[
            { header: 'Name', cell: (m) => m.name },
            { header: 'Email', cell: (m) => m.email },
            { header: 'Role', cell: (m) => roleLabels[m.role] },
            { header: 'Active', cell: (m) => (m.active ? 'Yes' : 'No') },
            { header: 'Last sign-in', cell: (m) => formatDateTime(m.lastSignInAt) },
          ]}
        />
      )}
    </QueryPreview>
  );
}
