'use client';

import { queryOptions } from '@tanstack/react-query';
import { Suspense, useMemo } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  type Resource,
  type ResourceConfig,
  resourceKey,
  RESOURCES,
  type ResourceType,
} from './config';

function RowActions({ config, row }: { config: ResourceConfig; row: Resource }) {
  const canEdit = useCan(config.module, 'E');
  const canToggle = useCan(config.module, 'D');
  const invalidate = [resourceKey(config.type)];
  const verb = row.isActive ? 'Nonaktifkan' : 'Aktifkan';
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {canEdit ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Ubah ${row.name}`}>Ubah</ActionButton>}
          title={`Ubah ${config.label}`}
          fields={config.editFields}
          initial={{
            name: row.name,
            category: row.category ?? '',
            roleLabel: row.roleLabel ?? '',
            phone: row.phone ?? '',
            condition: row.condition ?? '',
            notes: row.notes ?? '',
          }}
          submitLabel="Simpan"
          invalidate={invalidate}
          onSubmit={(values) => config.update(row.id, values)}
        />
      ) : null}
      {canToggle ? (
        <FormDialog
          trigger={<ActionButton aria-label={`${verb} ${row.name}`}>{verb}</ActionButton>}
          title={`${verb} ${row.name}?`}
          submitLabel={verb}
          destructive={row.isActive}
          invalidate={invalidate}
          onSubmit={() => config.setActive(row.id, !row.isActive)}
        />
      ) : null}
    </div>
  );
}

const column = createDataColumns<Resource>();

function middleColumns(config: ResourceConfig) {
  if (config.type === 'asset') {
    return [
      column.accessor('code', { header: 'Kode', cell: (info) => info.getValue() ?? '—' }),
      column.accessor('name', { header: 'Nama' }),
      column.display({
        id: 'detail',
        header: 'Keterangan',
        cell: (info) =>
          [info.row.original.category, info.row.original.condition].filter(Boolean).join(' · ') ||
          '—',
      }),
      column.accessor('notes', {
        header: 'Catatan teknis',
        cell: (info) => info.getValue() ?? '—',
      }),
    ];
  }
  if (config.type === 'operator') {
    return [
      column.accessor('name', { header: 'Nama' }),
      column.accessor('phone', {
        header: 'Kontak',
        cell: (info) => info.getValue() ?? '—',
      }),
    ];
  }
  return [
    column.accessor('name', { header: 'Nama' }),
    column.display({
      id: 'detail',
      header: config.type === 'talent' ? 'Kategori' : 'Peran',
      cell: (info) =>
        (config.type === 'talent' ? info.row.original.category : info.row.original.roleLabel) ??
        '—',
    }),
    column.accessor('phone', {
      header: 'Kontak',
      cell: (info) => info.getValue() ?? '—',
    }),
  ];
}

function ResourceTable({ config }: { config: ResourceConfig }) {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const active = get('status') === 'nonaktif' ? 'false' : 'true';
  const columns = useMemo(
    () =>
      column.columns([
        ...middleColumns(config),
        column.accessor('isActive', {
          header: 'Status',
          cell: (info) => (
            <StatusBadge
              tone={info.getValue() ? 'success' : 'neutral'}
              label={info.getValue() ? 'Aktif' : 'Nonaktif'}
            />
          ),
        }),
        column.display({
          id: 'actions',
          header: 'Aksi',
          cell: (info) => <RowActions config={config} row={info.row.original} />,
          meta: { align: 'right' },
        }),
      ]),
    [config],
  );

  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari nama" />
        <SelectFilter
          label="Status"
          name="status"
          allLabel="Aktif"
          options={[{ value: 'nonaktif', label: 'Nonaktif' }]}
        />
      </FilterBar>
      <DataTable
        label={`Daftar ${config.label}`}
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) => {
          const filter = { ...params, active, ...(search ? { search } : {}) } as const;
          return queryOptions({
            queryKey: [...resourceKey(config.type), { ...filter }],
            queryFn: ({ signal }) => config.list(filter, signal),
          });
        }}
      />
    </>
  );
}

function CreateButton({ config }: { config: ResourceConfig }) {
  return useCan(config.module, 'C') ? (
    <FormDialog
      trigger={<ActionButton variant="default">Tambah {config.label}</ActionButton>}
      title={`Tambah ${config.label}`}
      fields={config.createFields}
      initial={{ condition: 'Good' }}
      submitLabel="Simpan"
      invalidate={[resourceKey(config.type)]}
      onSubmit={config.create}
    />
  ) : null;
}

export function TalentCrewPage() {
  return (
    <RequirePermission module="talent_crew">
      <Suspense>
        <TalentCrew />
      </Suspense>
    </RequirePermission>
  );
}

function TalentCrew() {
  const type: ResourceType = useFilterParams().get('jenis') === 'crew' ? 'crew' : 'talent';
  const config = RESOURCES[type];
  return (
    <>
      <PageHeader title="Talent & Crew" actions={<CreateButton config={config} />} />
      <FilterBar>
        <SelectFilter
          label="Jenis"
          name="jenis"
          allLabel="Talent"
          options={[{ value: 'crew', label: 'Crew' }]}
        />
      </FilterBar>
      <ResourceTable key={type} config={config} />
    </>
  );
}

export function ResourcePage({ type, title }: { type: 'asset' | 'operator'; title: string }) {
  const config = RESOURCES[type];
  return (
    <RequirePermission module={config.module}>
      <PageHeader
        title={title}
        description={
          type === 'operator'
            ? 'Kontak operator mengikuti nomor telepon pada akun pengguna.'
            : undefined
        }
        actions={<CreateButton config={config} />}
      />
      <Suspense>
        <ResourceTable config={config} />
      </Suspense>
    </RequirePermission>
  );
}
