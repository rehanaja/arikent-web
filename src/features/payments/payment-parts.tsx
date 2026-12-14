import { createDataColumns } from '@/components/common/data-table';
import type { Option } from '@/components/common/filters';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import type { ListColumn } from '@/components/common/list-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { formatDate, formatRupiah } from '@/lib/format';

import type { Payment, PaymentStatus } from './api';

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const tone = status === 'Tervalidasi' ? 'success' : status === 'Dibatalkan' ? 'error' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

export const amountFields = (methods: Option[]): FieldSpec[] => [
  { name: 'amount', label: 'Nominal (rupiah)', kind: 'money', required: true, min: 1 },
  { name: 'paidOn', label: 'Tanggal', kind: 'date', required: true },
  { name: 'paymentMethodId', label: 'Metode', kind: 'select', options: methods },
];

export const amountBody = (values: FormValues) => ({
  amount: values.number('amount'),
  paidOn: values.text('paidOn'),
  paymentMethodId: values.optional('paymentMethodId'),
});

/** DP dikelola di halaman DP; sisanya di halaman pembayaran. */
const amountLink = (row: Payment) => (
  <TextLink href={row.kind === 'DP' ? `/down-payments/${row.id}` : `/payments/${row.id}`}>
    {row.direction === 'keluar' ? '−' : ''}
    {formatRupiah(row.amount)}
  </TextLink>
);

const column = createDataColumns<Payment>();

export const paymentColumns = column.columns([
  column.accessor('paidOn', { header: 'Tanggal', cell: (info) => formatDate(info.getValue()) }),
  column.accessor('kind', { header: 'Jenis' }),
  column.display({
    id: 'reference',
    header: 'Invoice / Inquiry',
    cell: (info) => info.row.original.invoice?.code ?? info.row.original.inquiry?.code ?? '—',
  }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => <PaymentStatusBadge status={info.getValue()} />,
  }),
  column.accessor('amount', {
    header: 'Nominal',
    cell: (info) => amountLink(info.row.original),
    meta: { align: 'right' },
  }),
]);

export const invoicePaymentColumns: ListColumn<Payment>[] = [
  { header: 'Tanggal', cell: (row) => formatDate(row.paidOn) },
  { header: 'Jenis', cell: (row) => row.kind },
  { header: 'Status', cell: (row) => <PaymentStatusBadge status={row.status} /> },
  { header: 'Nominal', cell: amountLink, align: 'right' },
];
