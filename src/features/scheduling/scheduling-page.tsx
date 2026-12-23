'use client';

import { useQuery } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { Suspense } from 'react';

import { DateFilter, FilterBar, SelectFilter } from '@/components/common/filters';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { TruncationNotice } from '@/components/common/truncation-notice';
import type { EventStatus } from '@/features/events/api';
import { EventStatusBadge } from '@/features/events/event-status';
import { intervalRange } from '@/features/events/operator-dialogs';
import { useCan, useIsOwnScope } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { type Allocation, allocationListQuery } from './api';
import { AllocationTable, RESOURCE_LABELS } from './allocation-table';
import { HoldSection } from './hold-section';
import { ScheduleSettings } from './schedule-settings';

/** Halaman "Jadwal Saya" khusus Operator (Figma Desktop 108:8927). */
function OperatorSchedule() {
  const canEvents = useCan('event_operations', 'V');
  const list = useQuery(allocationListQuery({ limit: 100 }));

  return (
    <>
      <PageHeader title="Jadwal Saya" description="Interval event yang ditugaskan kepada Anda." />
      <QueryState query={list}>
        {(page) => (
          <>
            <div className="overflow-hidden rounded-2xl glass-panel px-4 md:rounded-xl md:border md:bg-card md:p-0 md:backdrop-blur-none">
              <ListTable
                label="Jadwal Saya"
                rows={page.items}
                rowKey={(row) => row.id}
                empty="Belum ada jadwal yang ditugaskan kepada Anda."
                columns={[
                  {
                    header: 'Event',
                    cell: (row) =>
                      `${row.event.title}${row.event.location ? ` · ${row.event.location}` : ''}`,
                  },
                  { header: 'Tanggal', cell: (row) => formatDate(row.event.startsAt) },
                  {
                    header: 'Persiapan → bongkar',
                    cell: (row) => intervalRange(row, row.event.startsAt, row.event.endsAt),
                  },
                  {
                    header: 'Status',
                    cell: (row) => <EventStatusBadge status={row.event.status as EventStatus} />,
                  },
                  {
                    header: 'Aksi',
                    align: 'right',
                    cell: (row) =>
                      canEvents ? (
                        <TextLink href={`/events/${row.event.bookingEventId}`}>Buka</TextLink>
                      ) : null,
                  },
                ]}
              />
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-info px-4 py-3 text-xs leading-4 text-info-foreground">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Hanya jadwal Anda sendiri. Kalender resource lain, nilai booking, harga dan data
                finance tidak ditampilkan. Kendala dilaporkan melalui catatan di Event Saya.
              </p>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}

function Allocations() {
  const { get } = useFilterParams();
  const from = get('dari');
  const to = get('sampai');
  const resourceType = (Object.keys(RESOURCE_LABELS) as Allocation['resourceType'][]).find(
    (item) => item === get('jenis'),
  );
  const list = useQuery(
    allocationListQuery({
      limit: 100,
      ...(from ? { from: `${from}T00:00:00+07:00` } : {}),
      ...(to ? { to: `${to}T23:59:59+07:00` } : {}),
      ...(resourceType ? { resourceType } : {}),
    }),
  );

  return (
    <Section title="Alokasi" description="Alokasi ditambahkan dari halaman acara.">
      <FilterBar>
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
        <SelectFilter
          label="Jenis resource"
          name="jenis"
          options={Object.entries(RESOURCE_LABELS).map(([value, label]) => ({ value, label }))}
        />
      </FilterBar>
      <QueryState query={list}>
        {(page) => (
          <>
            <AllocationTable rows={page.items} />
            <TruncationNotice
              shown={page.items.length}
              total={page.meta.total}
              hint="Persempit rentang tanggal."
            />
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function SchedulingPage() {
  const isOwnScope = useIsOwnScope();

  return (
    <RequirePermission module="scheduling">
      {isOwnScope ? (
        <OperatorSchedule />
      ) : (
        <>
          <PageHeader title="Scheduling" description="Alokasi resource dan hold jadwal." />
          <Suspense>
            <Allocations />
            <HoldSection />
          </Suspense>
          <ScheduleSettings />
        </>
      )}
    </RequirePermission>
  );
}
