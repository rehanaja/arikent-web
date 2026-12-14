import { createDataColumns } from '@/components/common/data-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { formatRupiah } from '@/lib/format';

import type { Invoice } from './api';

export function InvoiceStatusBadge({ invoice }: { invoice: Invoice }) {
  // Invoice yang belum pernah terbit: versi aktifnya adalah drafnya sendiri.
  const { status } = invoice.activeVersion;
  const tone = status === 'Void' ? 'error' : status === 'Draft' ? 'neutral' : 'success';
  return <StatusBadge tone={tone} label={status} />;
}

export const invoiceTotal = (invoice: Invoice) => formatRupiah(invoice.activeVersion.total);

const column = createDataColumns<Invoice>();

export const invoiceColumns = column.columns([
  column.accessor('code', {
    header: 'Nomor',
    cell: (info) => (
      <TextLink href={`/invoices/${info.row.original.id}`}>{info.getValue()}</TextLink>
    ),
  }),
  column.accessor('clientName', { header: 'Klien' }),
  column.accessor('bookingCode', { header: 'Booking' }),
  column.display({
    id: 'status',
    header: 'Status',
    cell: (info) => <InvoiceStatusBadge invoice={info.row.original} />,
  }),
  column.display({
    id: 'total',
    header: 'Total',
    cell: (info) => invoiceTotal(info.row.original),
    meta: { align: 'right' },
  }),
]);
