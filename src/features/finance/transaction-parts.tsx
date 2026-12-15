'use client';

import { useQuery } from '@tanstack/react-query';

import { createDataColumns } from '@/components/common/data-table';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { vendorLookup } from '@/features/vendors';
import { useCan } from '@/lib/auth';
import { formatDate, formatRupiah } from '@/lib/format';

import {
  categoriesQuery,
  eventLookup,
  payeesQuery,
  type Transaction,
  type TransactionStatus,
} from './api';

export function TransactionStatusBadge({ status }: { status: TransactionStatus }) {
  const tone = status === 'Tervalidasi' ? 'success' : status === 'Dibatalkan' ? 'error' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

export const signedAmount = (row: { direction: 'masuk' | 'keluar'; amount: number }) =>
  `${row.direction === 'keluar' ? '−' : ''}${formatRupiah(row.amount)}`;

const column = createDataColumns<Transaction>();

export const transactionColumns = column.columns([
  column.accessor('paidOn', { header: 'Tanggal', cell: (info) => formatDate(info.getValue()) }),
  column.accessor('kind', { header: 'Jenis' }),
  column.display({
    id: 'subject',
    header: 'Keterangan',
    cell: (info) => {
      const row = info.row.original;
      return row.event?.title ?? row.booking?.code ?? row.category?.name ?? row.note ?? '—';
    },
  }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => <TransactionStatusBadge status={info.getValue()} />,
  }),
  column.accessor('amount', {
    header: 'Nominal',
    cell: (info) => (
      <TextLink href={`/transactions/${info.row.original.id}`}>
        {signedAmount(info.row.original)}
      </TextLink>
    ),
    meta: { align: 'right' },
  }),
]);

export type ExpenseKind = 'honor' | 'vendor' | 'operasional';

/** Field pengeluaran (dan pemasukan operasional) menurut jenisnya. */
export function useTransactionFields(kind: ExpenseKind, direction?: 'masuk' | 'keluar') {
  const canSeePayees = useCan('honor_event_cost', 'C');
  const categories = useQuery(categoriesQuery);
  const payees = useQuery({ ...payeesQuery, enabled: canSeePayees && kind === 'honor' });
  const event: FieldSpec = {
    name: 'eventId',
    label: kind === 'operasional' ? 'Acara (opsional)' : 'Acara',
    kind: 'lookup',
    required: kind !== 'operasional',
    source: eventLookup,
  };

  const fields: FieldSpec[] = [
    { name: 'amount', label: 'Nominal (rupiah)', kind: 'money', required: true, min: 1 },
    { name: 'paidOn', label: 'Tanggal', kind: 'date', required: true },
    event,
  ];
  if (kind === 'honor') {
    fields.push({
      name: 'payeeUserId',
      label: 'Penerima honor',
      kind: 'select',
      required: true,
      options: (payees.data ?? []).map((item) => ({
        value: item.id,
        label: `${item.name} (${item.role})`,
      })),
    });
  }
  if (kind === 'vendor') {
    fields.push({
      name: 'vendorId',
      label: 'Vendor',
      kind: 'lookup',
      required: true,
      source: vendorLookup,
    });
  }
  fields.push(
    {
      name: 'categoryId',
      label: 'Kategori',
      kind: 'select',
      options: (categories.data ?? [])
        .filter((item) => item.isActive && (!direction || item.direction === direction))
        .map((item) => ({ value: item.id, label: item.name })),
    },
    { name: 'note', label: 'Catatan', kind: 'textarea', max: 500 },
  );
  return fields;
}

export const transactionBody = (values: FormValues) => ({
  amount: values.number('amount'),
  paidOn: values.text('paidOn'),
  eventId: values.optional('eventId'),
  payeeUserId: values.optional('payeeUserId'),
  vendorId: values.optional('vendorId'),
  categoryId: values.optional('categoryId'),
  note: values.optional('note'),
});
