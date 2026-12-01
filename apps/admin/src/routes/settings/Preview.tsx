import { useGetSettings } from '@bookz/api-client';
import { formatDateTime, PreviewTable, QueryPreview } from '../../components/preview';

/** ISO weekday (1 = Monday … 7 = Sunday) to its name. */
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** BKZ-56 preview of the settings: support contacts, pickup slots and failure reasons. */
export function SettingsPreview() {
  const query = useGetSettings();

  return (
    <QueryPreview query={query} label="settings">
      {(settings) => (
        <div className="flex flex-col gap-6">
          <div className="max-w-2xl rounded-lg border border-sand bg-surface p-4">
            <h3 className="font-serif text-title text-ink">Support contacts</h3>
            <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-small text-ink">
              <dt className="text-label uppercase text-muted">Phone</dt>
              <dd>{settings.support.phone}</dd>
              <dt className="text-label uppercase text-muted">Email</dt>
              <dd>{settings.support.email}</dd>
              <dt className="text-label uppercase text-muted">WhatsApp</dt>
              <dd>{settings.support.whatsapp ?? '—'}</dd>
              <dt className="text-label uppercase text-muted">Hours</dt>
              <dd>{settings.support.hours}</dd>
            </dl>
          </div>

          <PreviewTable
            caption="Pickup and delivery slots"
            rows={settings.slotTemplates}
            rowKey={(slot) => slot.id}
            columns={[
              { header: 'Day', cell: (slot) => WEEKDAYS[slot.weekday - 1] ?? slot.weekday },
              { header: 'From', cell: (slot) => slot.startTime },
              { header: 'To', cell: (slot) => slot.endTime },
              { header: 'Visits', numeric: true, cell: (slot) => slot.capacity },
            ]}
          />

          <PreviewTable
            caption="Delivery failure reasons"
            rows={settings.failureReasons}
            rowKey={(reason) => reason.code}
            columns={[
              { header: 'Reason', cell: (reason) => reason.label },
              { header: 'Code', cell: (reason) => reason.code },
              { header: 'In use', cell: (reason) => (reason.active ? 'Yes' : 'No') },
            ]}
          />

          <p className="text-caption text-muted">
            Last changed {formatDateTime(settings.updatedAt)}
            {settings.updatedByName ? ` by ${settings.updatedByName}` : ''}
          </p>
        </div>
      )}
    </QueryPreview>
  );
}
