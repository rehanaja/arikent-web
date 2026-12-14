import {
  type ColumnDef,
  createColumnHelper,
  type RowData,
  tableFeatures,
} from '@tanstack/react-table';

export interface DataTableColumnMeta {
  /** `right` untuk uang dan angka yang dibandingkan antarbaris. */
  align?: 'right';
}

// Diberi tipe lewat variabel: hanya tipenya yang dipakai TanStack Table.
const columnMeta: DataTableColumnMeta = {};

// Pagination, sort, dan filter dikerjakan server, jadi tidak ada fitur tabel yang dipasang.
export const dataTableFeatures = tableFeatures({
  columnMeta,
});

export type DataTableColumn<TRow extends RowData> = ColumnDef<typeof dataTableFeatures, TRow>;

/**
 * Pembuat kolom bertipe. Definisikan hasilnya di luar komponen agar referensinya stabil.
 *
 * @example
 * const column = createDataColumns<ClientDto>();
 * const columns = column.columns([column.accessor('name', { header: 'Nama' })]);
 */
export function createDataColumns<TRow extends RowData>() {
  return createColumnHelper<typeof dataTableFeatures, TRow>();
}
