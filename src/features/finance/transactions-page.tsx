'use client';

import { useRouter } from 'next/navigation';
import { Suspense } from 'react';

import { DataTable } from '@/components/common/data-table';
import {
  DateFilter,
  FilterBar,
  SearchFilter,
  SelectFilter,
  toOptions,
} from '@/components/common/filters';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { useCan } from '@/lib/auth';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  createTransaction,
  TRANSACTION_KINDS,
  TRANSACTION_STATUSES,
  transactionKeys,
  transactionListQuery,
} from './api';
import {
  type ExpenseKind,
  transactionBody,
  transactionColumns,
  useTransactionFields,
} from './transaction-parts';

const LABELS: Record<ExpenseKind | 'income', string> = {
  honor: 'Catat honor',
  vendor: 'Catat biaya vendor',
  operasional: 'Catat pengeluaran',
  income: 'Catat pemasukan lain',
};

function AddTransaction({ type }: { type: ExpenseKind | 'income' }) {
  const router = useRouter();
  const kind = type === 'income' ? 'operasional' : type;
  const direction = type === 'income' ? 'masuk' : 'keluar';
  const fields = useTransactionFields(kind, direction);
  return (
    <FormDialog
      trigger={<ActionButton>{LABELS[type]}</ActionButton>}
      title={LABELS[type]}
      fields={fields}
      submitLabel="Simpan"
      successMessage="Transaksi dicatat"
      invalidate={[transactionKeys.all]}
      onSubmit={async (values) => {
        const created = await createTransaction({
          kind,
          direction,
          ...transactionBody(values),
        });
        router.push(`/transactions/${created.id}`);
      }}
    />
  );
}

function TransactionTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const kind = TRANSACTION_KINDS.find((item) => item === get('jenis'));
  const status = TRANSACTION_STATUSES.find((item) => item === get('status'));
  const direction = (['masuk', 'keluar'] as const).find((item) => item === get('arah'));
  const from = get('dari');
  const to = get('sampai');
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari" />
        <SelectFilter label="Jenis" name="jenis" options={toOptions(TRANSACTION_KINDS)} />
        <SelectFilter label="Arah" name="arah" options={toOptions(['masuk', 'keluar'])} />
        <SelectFilter label="Status" name="status" options={toOptions(TRANSACTION_STATUSES)} />
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
      </FilterBar>
      <DataTable
        label="Daftar transaksi"
        columns={transactionColumns}
        getRowId={(row) => row.id}
        query={(params) =>
          transactionListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(kind ? { kind } : {}),
            ...(status ? { status } : {}),
            ...(direction ? { direction } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
          })
        }
      />
    </>
  );
}

export function TransactionsPage() {
  const canCreate = useCan('income_expenses', 'C');
  // API juga memeriksa hak menurut arah uang.
  const canIncome = useCan('payment_tracking', 'C');
  const canExpense = useCan('honor_event_cost', 'C');
  const types = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter((type) =>
    type === 'income' ? canIncome : canExpense,
  );
  return (
    <RequirePermission module="income_expenses">
      <PageHeader
        title="Income & Expenses"
        description="Semua uang masuk dan keluar."
        actions={canCreate ? types.map((type) => <AddTransaction key={type} type={type} />) : null}
      />
      <Suspense>
        <TransactionTable />
      </Suspense>
    </RequirePermission>
  );
}
