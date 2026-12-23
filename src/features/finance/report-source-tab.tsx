'use client';

import { InfoIcon } from 'lucide-react';
import type { Route } from 'next';
import { useMemo } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';
import { formatDate, formatRupiah } from '@/lib/format';

import { type ReportFilterParams, type Transaction, transactionListQuery } from './api';
import {
  formatTransactionKind,
  formatTransactionSource,
  shortTransactionRef,
} from './report-period';

const column = createDataColumns<Transaction>();

function sourceHref(
  row: Transaction,
  access: { payment: boolean; transaction: boolean },
): Route | null {
  if (row.kind === 'DP') {
    if (access.payment) return `/down-payments/${row.id}` as Route;
    return access.transaction ? (`/transactions/${row.id}` as Route) : null;
  }
  if (row.kind === 'pelunasan' || row.kind === 'sebagian' || row.kind === 'refund') {
    if (access.payment) return `/payments/${row.id}` as Route;
    return access.transaction ? (`/transactions/${row.id}` as Route) : null;
  }
  return access.transaction ? (`/transactions/${row.id}` as Route) : null;
}

/** Tab "Rincian sumber" (Figma 115:8330): hanya transaksi Tervalidasi pada periode terpilih. */
export function ReportSourceTab({ filters }: { filters: ReportFilterParams }) {
  const canViewPayment = useCan('payment_tracking', 'V');
  const canViewTransaction = useCan('income_expenses', 'V');

  const columns = useMemo(
    () =>
      column.columns([
        column.display({
          id: 'ref',
          header: 'Referensi',
          cell: (info) => (
            <span className="font-medium tabular-nums" title={info.row.original.id}>
              {shortTransactionRef(info.row.original.id)}
            </span>
          ),
        }),
        column.display({
          id: 'kind',
          header: 'Jenis',
          cell: (info) => formatTransactionKind(info.row.original),
        }),
        column.display({
          id: 'source',
          header: 'Sumber',
          cell: (info) => formatTransactionSource(info.row.original),
        }),
        column.accessor('paidOn', {
          header: 'Tanggal',
          cell: (info) => <span className="whitespace-nowrap">{formatDate(info.getValue())}</span>,
        }),
        column.accessor('amount', {
          header: 'Nominal',
          cell: (info) => (
            <span className="whitespace-nowrap tabular-nums">{formatRupiah(info.getValue())}</span>
          ),
          meta: { align: 'right' },
        }),
        column.accessor('status', {
          header: 'Validasi',
          cell: (info) => <StatusBadge tone="success" label={info.getValue()} />,
        }),
        column.display({
          id: 'actions',
          header: '',
          cell: (info) => {
            const href = sourceHref(info.row.original, {
              payment: canViewPayment,
              transaction: canViewTransaction,
            });
            return href ? <TextLink href={href}>Buka sumber</TextLink> : null;
          },
          meta: { align: 'right' },
        }),
      ]),
    [canViewPayment, canViewTransaction],
  );

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        label="Rincian transaksi tervalidasi"
        columns={columns}
        getRowId={(row) => row.id}
        emptyTitle="Belum ada transaksi tervalidasi"
        emptyDescription="Tidak ada transaksi berstatus Tervalidasi pada periode dan filter terpilih."
        query={(params) =>
          transactionListQuery({
            ...params,
            status: 'Tervalidasi',
            ...(filters.from ? { from: filters.from } : {}),
            ...(filters.to ? { to: filters.to } : {}),
            ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
            ...(filters.eventId ? { eventId: filters.eventId } : {}),
          })
        }
      />

      <div className="flex items-start gap-3 rounded-md bg-info p-3 text-xs leading-4 text-info-foreground print:hidden">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Rincian hanya menampilkan transaksi Tervalidasi pada periode terpilih. “Buka sumber”
          memeriksa scope; agregat tidak menjadi jalur ke field yang tidak berizin.
        </p>
      </div>
    </div>
  );
}
