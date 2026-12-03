import type { ReactNode } from 'react';

export interface Column<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  /** Right-align numbers. */
  numeric?: boolean;
}

/**
 * A plain table whose cells may hold links and buttons (the read-only PreviewTable may not).
 * TODO(BKZ-06): use the UI kit's table once it exists; candidate to share.
 */
export function DataTable<Row>({
  caption,
  rows,
  columns,
  rowKey,
}: {
  /** Names the table for screen readers and is shown above it. */
  caption: string;
  rows: readonly Row[];
  columns: readonly Column<Row>[];
  rowKey: (row: Row) => string;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-sand bg-surface">
      <table className="w-full border-collapse text-left text-body-small text-ink">
        <caption className="px-4 pb-2 pt-3 text-left font-serif text-title text-ink">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-sand bg-background">
            {columns.map((column) => (
              <th
                key={column.header}
                scope="col"
                className={`whitespace-nowrap px-4 py-2 text-label uppercase text-muted ${column.numeric ? 'text-right' : ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-sand last:border-b-0">
              {columns.map((column) => (
                <td
                  key={column.header}
                  className={`px-4 py-2 align-middle ${column.numeric ? 'text-right tabular-nums' : ''}`}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
