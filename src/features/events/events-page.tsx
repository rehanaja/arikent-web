'use client';

import { useQuery } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import {
  DateFilter,
  FilterBar,
  SearchFilter,
  SelectFilter,
  toOptions,
} from '@/components/common/filters';
import { ListTable } from '@/components/common/list-table';
import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { useIsOwnScope } from '@/lib/auth';
import { formatDate, formatDateTime } from '@/lib/format';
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

/** Halaman "Event Saya · Daftar" khusus Operator (Figma Desktop 112:6478). */
function OperatorEventList() {
  const list = useQuery(eventListQuery({ page: 1, limit: 100 }));
  return (
    <>
      <PageHeader title="Event Saya" description="Event yang ditugaskan kepada Anda." />
      <QueryState query={list}>
        {(page) => (
          <>
            <div className="overflow-hidden rounded-2xl glass-panel px-4 md:rounded-xl md:border md:bg-card md:p-0 md:backdrop-blur-none">
              <ListTable
                label="Event Saya"
                rows={page.items}
                rowKey={(row) => row.eventId}
                empty="Belum ada event yang ditugaskan kepada Anda."
                columns={[
                  { header: 'Event', cell: (row) => row.title },
                  { header: 'Tanggal', cell: (row) => formatDate(row.startsAt) },
                  { header: 'Lokasi', cell: (row) => row.location ?? '—' },
                  {
                    header: 'Status',
                    cell: (row) => <EventStatusBadge status={row.status} />,
                  },
                  {
                    header: 'Aksi',
                    align: 'right',
                    cell: (row) => (
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        {row.status !== 'Cancelled' && row.status !== 'Completed' ? (
                          <NavigateMapsButton
                            locationMapUrl={row.locationMapUrl}
                            location={row.location}
                            size="xs"
                          />
                        ) : null}
                        <TextLink href={`/events/${row.eventId}`}>Buka</TextLink>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-info px-4 py-3 text-xs leading-4 text-info-foreground">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Hanya event yang ditugaskan kepada Anda. Tidak ada harga, invoice, DP atau data
                finance, termasuk di pencarian, notifikasi, lampiran dan unduhan (Q14 #3).
              </p>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}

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
  const isOwnScope = useIsOwnScope();

  return (
    <RequirePermission module="event_operations">
      {isOwnScope ? (
        <OperatorEventList />
      ) : (
        <>
          <PageHeader
            title="Event Operations"
            description="Persiapan, penugasan, dan pelaksanaan acara."
            actions={<TextLink href="/issues">Daftar kendala</TextLink>}
          />
          <Suspense>
            <EventTable />
          </Suspense>
        </>
      )}
    </RequirePermission>
  );
}
