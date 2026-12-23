'use client';

import { useQuery } from '@tanstack/react-query';

import { FilterBar, SelectFilter, toOptions } from '@/components/common/filters';
import type { LookupSource } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { resourceLookup, type ResourceType } from '@/features/resources';
import { api, PAGINATION, unwrap } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { TruncationNotice } from '@/components/common/truncation-notice';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { createHold, type Hold, holdKeys, holdListQuery, releaseHold } from './api';
import { RESOURCE_LABELS } from './allocation-table';

const STATUSES: Hold['status'][] = ['Aktif', 'Kedaluwarsa', 'Dilepas', 'Dikonversi'];

const inquiryLookup: LookupSource = {
  key: ['inquiries', 'list', 'holds'],
  load: async (search, signal) => {
    const page = await unwrap(
      api.GET('/api/v1/inquiries', {
        params: { query: { limit: PAGINATION.maxLimit, ...(search ? { search } : {}) } },
        signal,
      }),
    );
    // Server menolak hold untuk inquiry yang sudah dikonversi atau ditutup.
    return page.items
      .filter((item) => item.status !== 'Dikonversi' && item.status !== 'Ditutup')
      .map((item) => ({
        value: item.id,
        label: `${item.code} — ${item.client.name}`,
      }));
  },
};

/** Satu dialog per jenis resource, sehingga pilihan resource selalu sesuai jenisnya. */
function AddHold({ type }: { type: ResourceType }) {
  return (
    <FormDialog
      trigger={<ActionButton>Hold {RESOURCE_LABELS[type]}</ActionButton>}
      title={`Hold jadwal ${RESOURCE_LABELS[type]}`}
      fields={[
        {
          name: 'inquiryId',
          label: 'Inquiry',
          kind: 'lookup',
          required: true,
          source: inquiryLookup,
        },
        {
          name: 'resourceId',
          label: RESOURCE_LABELS[type],
          kind: 'lookup',
          required: true,
          source: resourceLookup(type),
        },
        { name: 'startsAt', label: 'Mulai (WIB)', kind: 'datetime', required: true },
        { name: 'endsAt', label: 'Selesai (WIB)', kind: 'datetime', required: true },
        { name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 },
      ]}
      submitLabel="Simpan hold"
      invalidate={[holdKeys.all]}
      onSubmit={(values) =>
        createHold({
          inquiryId: values.text('inquiryId'),
          resourceType: type,
          resourceId: values.text('resourceId'),
          startsAt: values.dateTime('startsAt') ?? '',
          endsAt: values.dateTime('endsAt') ?? '',
          reason: values.text('reason'),
        })
      }
    />
  );
}

export function HoldSection() {
  const canCreateSchedule = useCan('scheduling', 'C');
  const canSeeInquiries = useCan('inquiry', 'V');
  const canCreate = canCreateSchedule && canSeeInquiries;
  const canRelease = useCan('scheduling', 'D');
  const canSeeTalentCrew = useCan('talent_crew', 'V');
  const canSeeAssets = useCan('sound_assets', 'V');
  const canSeeOperators = useCan('operators', 'V');
  const allowedResourceTypes = (Object.keys(RESOURCE_LABELS) as ResourceType[]).filter((type) => {
    if (type === 'talent' || type === 'crew') return canSeeTalentCrew;
    if (type === 'asset') return canSeeAssets;
    return canSeeOperators;
  });
  const value = useFilterParams().get('hold');
  const status = STATUSES.find((item) => item === value);
  const list = useQuery(holdListQuery({ page: 1, limit: 100, ...(status ? { status } : {}) }));

  return (
    <Section
      title="Hold jadwal"
      description="Penanda sementara untuk inquiry. Bertumpuk hanya menjadi peringatan."
      actions={
        canCreate ? allowedResourceTypes.map((type) => <AddHold key={type} type={type} />) : null
      }
    >
      <FilterBar>
        <SelectFilter label="Status hold" name="hold" options={toOptions(STATUSES)} />
      </FilterBar>
      <QueryState query={list}>
        {(page) => (
          <>
            <ListTable
              label="Hold jadwal"
              rows={page.items}
              rowKey={(row) => row.id}
              empty="Tidak ada hold."
              columns={[
                { header: 'Resource', cell: (row) => row.resourceName },
                { header: 'Inquiry', cell: (row) => row.inquiryCode },
                {
                  header: 'Waktu',
                  cell: (row) => `${formatDateTime(row.startsAt)} – ${formatDateTime(row.endsAt)}`,
                },
                { header: 'Berlaku sampai', cell: (row) => formatDateTime(row.expiresAt) },
                {
                  header: 'Bertumpuk',
                  cell: (row) => row.overlappingAllocations + row.overlappingHolds,
                  align: 'right',
                },
                { header: 'Status', cell: (row) => row.status },
                {
                  header: 'Aksi',
                  cell: (row) =>
                    canRelease && row.status === 'Aktif' ? (
                      <FormDialog
                        trigger={
                          <ActionButton aria-label={`Lepas hold ${row.resourceName}`}>
                            Lepas
                          </ActionButton>
                        }
                        title="Lepas hold?"
                        submitLabel="Lepas"
                        destructive
                        invalidate={[holdKeys.all]}
                        onSubmit={() => releaseHold(row.id)}
                      />
                    ) : null,
                },
              ]}
            />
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
