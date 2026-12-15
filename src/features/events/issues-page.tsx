'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { FilterBar, SelectFilter } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TruncationNotice } from '@/components/common/truncation-notice';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { issueListQuery } from './api';
import { IssueList } from './issue-list';

function Issues() {
  const open = useFilterParams().get('status') === 'selesai' ? 'false' : 'true';
  const list = useQuery(issueListQuery({ page: 1, limit: 100, open }));
  return (
    <Section title="Kendala">
      <FilterBar>
        <SelectFilter
          label="Status"
          name="status"
          allLabel="Terbuka"
          options={[{ value: 'selesai', label: 'Selesai' }]}
        />
      </FilterBar>
      <QueryState query={list}>
        {(page) => (
          <>
            <IssueList issues={page.items} showEvent />
            <TruncationNotice
              shown={page.items.length}
              total={page.meta.total}
              hint="Yang lama ada di halaman acaranya."
            />
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function IssuesPage() {
  return (
    <RequirePermission module="event_operations">
      <PageHeader title="Kendala acara" />
      <Suspense>
        <Issues />
      </Suspense>
    </RequirePermission>
  );
}
