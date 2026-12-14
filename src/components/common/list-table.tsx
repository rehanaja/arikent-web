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
  );
}
