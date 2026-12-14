'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { DateFilter, FilterBar, SelectFilter } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { type Allocation, allocationListQuery } from './api';
import { AllocationTable, RESOURCE_LABELS } from './allocation-table';
import { HoldSection } from './hold-section';
import { ScheduleSettings } from './schedule-settings';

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
            {page.meta.total > page.items.length ? (
              <p className="text-sm text-muted-foreground">
                Menampilkan {page.items.length} dari {page.meta.total}. Persempit rentang tanggal.
              </p>
            ) : null}
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function SchedulingPage() {
  return (
    <RequirePermission module="scheduling">
      <PageHeader title="Scheduling" description="Alokasi resource dan hold jadwal." />
      <Suspense>
        <Allocations />
        <HoldSection />
      </Suspense>
      <ScheduleSettings />
    </RequirePermission>
  );
}
