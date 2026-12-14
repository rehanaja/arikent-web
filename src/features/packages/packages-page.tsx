'use client';

import { useRouter } from 'next/navigation';
import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { createPackage, type Package, packageKeys, packageListQuery } from './api';
import { useVersionFields, versionBody } from './package-fields';

const column = createDataColumns<Package>();
const columns = column.columns([
  column.accessor('code', { header: 'Kode' }),
  column.accessor('name', {
    header: 'Nama',
    cell: (info) => (
      <TextLink href={`/packages/${info.row.original.id}`}>{info.getValue()}</TextLink>
    ),
  }),
  column.accessor('isPublic', {
    header: 'Publik',
    cell: (info) => (info.getValue() ? 'Ya' : 'Tidak'),
  }),
  column.display({
    id: 'price',
    header: 'Harga',
    cell: (info) => formatRupiah(info.row.original.currentVersion?.publicPrice),
    meta: { align: 'right' },
  }),
]);

function PackageTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const archived = get('arsip') === 'ya';
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari nama atau kode" />
        <SelectFilter
          label="Arsip"
          name="arsip"
          allLabel="Aktif"
          options={[{ value: 'ya', label: 'Diarsipkan' }]}
        />
      </FilterBar>
      <DataTable
        label="Daftar paket"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          packageListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(archived ? { archived } : {}),
          })
        }
      />
    </>
  );
}

export function PackagesPage() {
  const router = useRouter();
  const canCreate = useCan('packages', 'C');
  const versionFields = useVersionFields();
  return (
    <RequirePermission module="packages">
      <PageHeader
        title="Packages"
        description="Paket acara dan versinya."
        actions={
          canCreate && versionFields ? (
            <FormDialog
              trigger={<Button>Tambah paket</Button>}
              title="Tambah paket"
              fields={[
                { name: 'code', label: 'Kode', kind: 'text', required: true, max: 30 },
                { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
                { name: 'isPublic', label: 'Tampilkan sebagai paket publik', kind: 'checkbox' },
                ...versionFields,
              ]}
              submitLabel="Simpan"
              successMessage="Paket ditambahkan"
              invalidate={[packageKeys.all]}
              onSubmit={async (values) => {
                const created = await createPackage({
                  code: values.text('code'),
                  name: values.text('name'),
                  isPublic: values.flag('isPublic'),
                  version: versionBody(values),
                });
                router.push(`/packages/${created.id}`);
              }}
            />
          ) : null
        }
      />
      <Suspense>
        <PackageTable />
      </Suspense>
    </RequirePermission>
  );
}
