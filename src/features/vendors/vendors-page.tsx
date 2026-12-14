'use client';

import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter } from '@/components/common/filters';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { useCan } from '@/lib/auth';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  archiveVendor,
  createVendor,
  updateVendor,
  type Vendor,
  vendorKeys,
  vendorListQuery,
} from './api';

const FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
  { name: 'category', label: 'Kategori', kind: 'text', max: 80 },
  { name: 'contactName', label: 'Nama kontak', kind: 'text', max: 120 },
  { name: 'waNumber', label: 'Nomor WhatsApp', kind: 'tel', max: 30 },
  { name: 'notes', label: 'Catatan', kind: 'textarea', max: 1000 },
];

const body = (values: FormValues) => ({
  name: values.text('name'),
  category: values.text('category'),
  contactName: values.text('contactName'),
  waNumber: values.text('waNumber'),
  notes: values.text('notes'),
});

/** Saat membuat, isian kosong tidak dikirim. */
const createBody = (values: FormValues) => {
  const { name, ...rest } = body(values);
  return { name, ...Object.fromEntries(Object.entries(rest).filter(([, value]) => value)) };
};

function RowActions({ vendor }: { vendor: Vendor }) {
  const canEdit = useCan('crm_vendors', 'E');
  const canArchive = useCan('crm_vendors', 'D');
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {canEdit ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Ubah ${vendor.name}`}>Ubah</ActionButton>}
          title="Ubah vendor"
          fields={FIELDS}
          initial={{
            name: vendor.name,
            category: vendor.category ?? '',
            contactName: vendor.contactName ?? '',
            waNumber: vendor.waNumber ?? '',
            notes: vendor.notes ?? '',
          }}
          submitLabel="Simpan"
          invalidate={[vendorKeys.all]}
          onSubmit={(values) => updateVendor(vendor.id, body(values))}
        />
      ) : null}
      {canArchive ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Arsipkan ${vendor.name}`}>Arsipkan</ActionButton>}
          title={`Arsipkan ${vendor.name}?`}
          submitLabel="Arsipkan"
          destructive
          invalidate={[vendorKeys.all]}
          onSubmit={() => archiveVendor(vendor.id)}
        />
      ) : null}
    </div>
  );
}

const column = createDataColumns<Vendor>();
const columns = column.columns([
  column.accessor('name', { header: 'Nama' }),
  column.accessor('category', { header: 'Kategori', cell: (info) => info.getValue() ?? '—' }),
  column.accessor('contactName', { header: 'Kontak', cell: (info) => info.getValue() ?? '—' }),
  column.accessor('waNumber', { header: 'WhatsApp', cell: (info) => info.getValue() ?? '—' }),
  column.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => <RowActions vendor={info.row.original} />,
    meta: { align: 'right' },
  }),
]);

function VendorTable() {
  const search = useFilterParams().get('search').trim();
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari vendor" />
      </FilterBar>
      <DataTable
        label="Daftar vendor"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) => vendorListQuery({ ...params, ...(search ? { search } : {}) })}
      />
    </>
  );
}

export function VendorsPage() {
  const canCreate = useCan('crm_vendors', 'C');
  return (
    <RequirePermission module="crm_vendors">
      <PageHeader
        title="Vendors"
        actions={
          canCreate ? (
            <FormDialog
              trigger={<ActionButton variant="default">Tambah vendor</ActionButton>}
              title="Tambah vendor"
              fields={FIELDS}
              submitLabel="Simpan"
              invalidate={[vendorKeys.all]}
              onSubmit={(values) => createVendor(createBody(values))}
            />
          ) : null
        }
      />
      <Suspense>
        <VendorTable />
      </Suspense>
    </RequirePermission>
  );
}
