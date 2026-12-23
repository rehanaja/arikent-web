'use client';

import { Suspense, useMemo } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter, toOptions } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { useCapability } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { type Booking, BOOKING_STATUSES, bookingListQuery } from './api';
import { BookingStatusBadge } from './booking-parts';

const column = createDataColumns<Booking>();

function BookingTable() {
  const { get } = useFilterParams();
  const canViewPrice = useCapability('booking:view_price');
  const search = get('search').trim();
  const status = BOOKING_STATUSES.find((item) => item === get('status'));

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('code', {
          header: 'Kode',
          cell: (info) => (
            <TextLink href={`/bookings/${info.row.original.id}`}>{info.getValue()}</TextLink>
          ),
        }),
        column.display({
          id: 'client',
          header: 'Klien',
          cell: (info) => info.row.original.client.name,
        }),
        column.display({
          id: 'first',
          header: 'Acara pertama',
          cell: (info) => formatDateTime(info.row.original.events[0]?.startsAt),
        }),
        column.accessor('status', {
          header: 'Status',
          cell: (info) => <BookingStatusBadge status={info.getValue()} />,
        }),
        ...(canViewPrice
          ? [
              column.accessor('totalPrice', {
                header: 'Total',
                cell: (info) => formatRupiah(info.getValue()),
                meta: { align: 'right' },
              }),
            ]
          : []),
      ]),
    [canViewPrice],
  );
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari kode atau klien" />
        <SelectFilter label="Status" name="status" options={toOptions(BOOKING_STATUSES)} />
      </FilterBar>
      <DataTable
        label="Daftar booking"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          bookingListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(status ? { status } : {}),
          })
        }
      />
    </>
  );
}

export function BookingsPage() {
  return (
    <RequirePermission module="booking">
      <PageHeader title="Booking" description="Dibuat dari inquiry yang DP-nya sudah divalidasi." />
      <Suspense>
        <BookingTable />
      </Suspense>
    </RequirePermission>
  );
}
