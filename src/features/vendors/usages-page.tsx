'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { FilterBar, SelectFilter, toOptions } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TruncationNotice } from '@/components/common/truncation-notice';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { USAGE_STATUSES, usageListQuery } from './api';
import { UsageTable } from './usage-parts';

function Usages() {
  const value = useFilterParams().get('status');
  const status = USAGE_STATUSES.find((item) => item === value);
  const list = useQuery(usageListQuery({ limit: 100, ...(status ? { status } : {}) }));
  return (
    <Section title="Daftar">
      <FilterBar>
        <SelectFilter label="Status" name="status" options={toOptions(USAGE_STATUSES)} />
      </FilterBar>
      <QueryState query={list}>
        {(page) => (
          <>
            <UsageTable rows={page.items} />
            <TruncationNotice
              shown={page.items.length}
              total={page.meta.total}
              hint="Saring menurut status."
            />
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function VendorUsagesPage() {
  return (
    <RequirePermission module="vendor_usage">
      <PageHeader title="Vendor Usage" description="Diajukan dari halaman acara." />
      <Suspense>
        <Usages />
      </Suspense>
    </RequirePermission>
  );
}
