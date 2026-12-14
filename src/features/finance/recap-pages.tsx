'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { Details } from '@/components/common/details';
import { DateFilter, FilterBar, SearchFilter } from '@/components/common/filters';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import type { ApiSchema } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { recapListQuery, recapQuery } from './api';
import { signedAmount, TransactionStatusBadge } from './transaction-parts';

type Recap = ApiSchema<'RecapDto'>;

const column = createDataColumns<Recap>();
const money = (header: string, key: 'honor' | 'vendor' | 'operasional' | 'total') =>
  column.accessor(key, {
    header,
    cell: (info) => formatRupiah(info.getValue()),
    meta: { align: 'right' },
  });
const columns = column.columns([
  column.display({
    id: 'event',
    header: 'Acara',
    cell: (info) => (
      <TextLink href={`/honor-recap/${info.row.original.event.id}`}>
        {info.row.original.event.title}
      </TextLink>
    ),
  }),
  column.display({
    id: 'date',
    header: 'Tanggal',
    cell: (info) => formatDateTime(info.row.original.event.startsAt),
  }),
  money('Honor', 'honor'),
  money('Vendor', 'vendor'),
  money('Operasional', 'operasional'),
  money('Total', 'total'),
  column.accessor('unvalidatedCount', { header: 'Belum valid', meta: { align: 'right' } }),
]);

function RecapTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const from = get('dari');
  const to = get('sampai');
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari acara" />
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
      </FilterBar>
      <DataTable
        label="Rekap biaya acara"
        columns={columns}
        getRowId={(row) => row.event.id}
        query={(params) =>
          recapListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
          })
        }
      />
    </>
  );
}

export function RecapPage() {
  return (
    <RequirePermission module="honor_event_cost">
      <PageHeader
        title="Honor & Event Cost Recap"
        description="Biaya per acara. Dicatat di Income & Expenses."
      />
      <Suspense>
        <RecapTable />
      </Suspense>
    </RequirePermission>
  );
}

export function RecapDetail({ eventId }: { eventId: string }) {
  const detail = useQuery(recapQuery(eventId));
  const canSeeTransactions = useCan('income_expenses', 'V');

  return (
    <RequirePermission module="honor_event_cost">
      <QueryState query={detail}>
        {(data) => (
          <>
            <PageHeader
              title={data.event.title}
              description={`${data.booking.code} · ${formatDateTime(data.event.startsAt)}`}
            />
            <Section title="Ringkasan">
              <Details
                items={[
                  ['Honor', formatRupiah(data.honor)],
                  ['Vendor', formatRupiah(data.vendor)],
                  ['Operasional', formatRupiah(data.operasional)],
                  ['Total', formatRupiah(data.total)],
                  ['Sudah tervalidasi', formatRupiah(data.validatedTotal)],
                  ['Belum tervalidasi', `${String(data.unvalidatedCount)} transaksi`],
                ]}
              />
            </Section>
            <Section title="Transaksi">
              <ListTable
                label="Transaksi acara"
                rows={data.transactions}
                rowKey={(row) => row.id}
                empty="Belum ada biaya."
                columns={[
                  { header: 'Tanggal', cell: (row) => formatDate(row.paidOn) },
                  { header: 'Jenis', cell: (row) => row.kind },
                  { header: 'Penerima', cell: (row) => row.payee?.name ?? row.vendor?.name ?? '—' },
                  {
                    header: 'Status',
                    cell: (row) => <TransactionStatusBadge status={row.status} />,
                  },
                  {
                    header: 'Nominal',
                    align: 'right',
                    cell: (row) =>
                      canSeeTransactions ? (
                        <TextLink href={`/transactions/${row.id}`}>{signedAmount(row)}</TextLink>
                      ) : (
                        signedAmount(row)
                      ),
                  },
                ]}
              />
            </Section>
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
