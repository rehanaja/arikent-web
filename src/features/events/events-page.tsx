'use client';

import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import {
  DateFilter,
  FilterBar,
  SearchFilter,
  SelectFilter,
  toOptions,
} from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { formatDateTime } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { EVENT_STATUSES, eventListQuery, type EventSummary } from './api';
import { EventStatusBadge } from './event-status';

const column = createDataColumns<EventSummary>();
const columns = column.columns([
  column.accessor('title', {
    header: 'Acara',
    cell: (info) => (
      <TextLink href={`/events/${info.row.original.eventId}`}>{info.getValue()}</TextLink>
    ),
  }),
  column.accessor('startsAt', {
    header: 'Mulai',
    cell: (info) => formatDateTime(info.getValue()),
  }),
  column.accessor('location', { header: 'Lokasi', cell: (info) => info.getValue() ?? '—' }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => <EventStatusBadge status={info.getValue()} />,
  }),
  column.accessor('openIssues', { header: 'Kendala terbuka', meta: { align: 'right' } }),
]);

function EventTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const status = EVENT_STATUSES.find((item) => item === get('status'));
  const from = get('dari');
  const to = get('sampai');
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari acara" />
        <SelectFilter label="Status" name="status" options={toOptions(EVENT_STATUSES)} />
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
      </FilterBar>
      <DataTable
        label="Daftar acara"
        columns={columns}
        getRowId={(row) => row.eventId}
        query={(params) =>
          eventListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(status ? { status } : {}),
            ...(from ? { from: `${from}T00:00:00+07:00` } : {}),
            ...(to ? { to: `${to}T23:59:59+07:00` } : {}),
          })
        }
      />
    </>
  );
}

export function EventsPage() {
  return (
    <RequirePermission module="event_operations">
      <PageHeader
        title="Event Operations"
        description="Persiapan, penugasan, dan pelaksanaan acara."
        actions={<TextLink href="/issues">Daftar kendala</TextLink>}
      />
      <Suspense>
        <EventTable />
      </Suspense>
    </RequirePermission>
  );
}
