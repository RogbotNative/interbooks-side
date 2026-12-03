import type { ReactNode } from 'react';

export interface PreviewColumn<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  /** Right-align numbers and money. */
  numeric?: boolean;
}

export interface PreviewTableProps<Row> {
  /** Read by screen readers and shown above the table. */
  caption: string;
  rows: readonly Row[];
  columns: readonly PreviewColumn<Row>[];
  rowKey: (row: Row) => string;
  /** The page has more rows than shown: the API returned a next-page cursor. */
  more?: boolean;
}

/**
 * A plain, read-only table for the previews (BKZ-56): no sorting, filtering or actions.
 * TODO(BKZ-06): use the UI kit's table once it exists.
 */
export function PreviewTable<Row>({
  caption,
  rows,
  columns,
  rowKey,
  more,
}: PreviewTableProps<Row>) {
  return (
    <div className="overflow-x-auto rounded-lg border border-sand bg-surface">
      <table className="w-full border-collapse text-left text-body-small text-ink">
        <caption className="px-4 pb-2 pt-3 text-left font-serif text-title text-ink">
          {caption}
          {more ? (
            <span className="ml-2 font-sans text-caption text-muted">
              Showing the first {rows.length}
            </span>
          ) : null}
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
                  className={`px-4 py-2 align-top ${column.numeric ? 'text-right tabular-nums' : ''}`}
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
