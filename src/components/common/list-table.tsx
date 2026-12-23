import type { ReactNode } from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface ListColumn<TRow> {
  header: string;
  cell: (row: TRow) => ReactNode;
  /** `right` untuk uang dan angka. */
  align?: 'right';
}

/** Tabel untuk daftar yang tidak dipaginasi server. Daftar berhalaman memakai `DataTable`. */
export function ListTable<TRow>({
  label,
  rows,
  columns,
  rowKey,
  empty = 'Belum ada data.',
}: {
  label: string;
  rows: TRow[];
  columns: ListColumn<TRow>[];
  rowKey: (row: TRow) => string;
  empty?: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const align = (column: ListColumn<TRow>) => (column.align ? 'text-right' : undefined);
  return (
    <>
      <div className="hidden md:block">
        <Table aria-label={label}>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.header} className={align(column)}>
                  {column.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.header} className={align(column)}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul aria-label={label} className="divide-y divide-border md:hidden">
        {rows.map((row) => {
          const actionCol = columns.find((col) => col.header === 'Aksi');
          const dataCols = columns.filter((col) => col.header !== 'Aksi');
          const primary = dataCols[0];
          const secondary = dataCols.slice(1);
          const actionContent = actionCol ? actionCol.cell(row) : null;
          return (
            <li key={rowKey(row)} className="flex flex-col gap-1.5 py-3">
              {primary ? (
                <div className="text-sm leading-5 font-medium text-foreground">
                  {primary.cell(row)}
                </div>
              ) : null}
              {secondary.length > 0 ? (
                <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-muted-foreground">
                  {secondary.map((col) => (
                    <div key={col.header} className="inline-flex items-center gap-1">
                      <dt className="text-muted-foreground/80">{col.header}:</dt>
                      <dd className="text-foreground/90">{col.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {actionContent ? <div className="pt-1">{actionContent}</div> : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
