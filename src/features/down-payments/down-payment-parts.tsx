import { createDataColumns } from '@/components/common/data-table';
import type { Option } from '@/components/common/filters';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import type { ListColumn } from '@/components/common/list-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { formatDate, formatRupiah } from '@/lib/format';

import type { DownPayment, DownPaymentStatus } from './api';

export function DownPaymentStatusBadge({ status }: { status: DownPaymentStatus }) {
  const tone = status === 'Tervalidasi' ? 'success' : status === 'Dibatalkan' ? 'error' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

export const downPaymentFields = (methods: Option[]): FieldSpec[] => [
  { name: 'amount', label: 'Nominal (rupiah)', kind: 'money', required: true, min: 1 },
  { name: 'paidOn', label: 'Tanggal diterima', kind: 'date', required: true },
  { name: 'paymentMethodId', label: 'Metode', kind: 'select', options: methods },
  { name: 'note', label: 'Catatan', kind: 'textarea', max: 500 },
];

export const downPaymentBody = (values: FormValues) => ({
  amount: values.number('amount'),
  paidOn: values.text('paidOn'),
  paymentMethodId: values.optional('paymentMethodId'),
  note: values.optional('note'),
});

const amountLink = (row: DownPayment) => (
  <TextLink href={`/down-payments/${row.id}`}>{formatRupiah(row.amount)}</TextLink>
);

const column = createDataColumns<DownPayment>();

export const downPaymentColumns = column.columns([
  column.display({
    id: 'inquiry',
    header: 'Inquiry',
    cell: (info) => info.row.original.inquiry.code,
  }),
  column.display({
    id: 'client',
    header: 'Klien',
    cell: (info) => info.row.original.inquiry.clientName,
  }),
  column.accessor('paidOn', { header: 'Diterima', cell: (info) => formatDate(info.getValue()) }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => <DownPaymentStatusBadge status={info.getValue()} />,
  }),
  column.accessor('amount', {
    header: 'Nominal',
    cell: (info) => amountLink(info.row.original),
    meta: { align: 'right' },
  }),
]);

export const inquiryDownPaymentColumns: ListColumn<DownPayment>[] = [
  { header: 'Diterima', cell: (row) => formatDate(row.paidOn) },
  { header: 'Status', cell: (row) => <DownPaymentStatusBadge status={row.status} /> },
  { header: 'Nominal', cell: amountLink, align: 'right' },
];
