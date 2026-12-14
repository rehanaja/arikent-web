'use client';

import { Suspense } from 'react';
import { useRouter } from 'next/navigation';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { Can } from '@/lib/auth';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { type Client, clientKeys, clientListQuery, createClient } from './api';
import { CLIENT_FIELDS, clientBody } from './client-fields';

const column = createDataColumns<Client>();
const columns = column.columns([
  column.accessor('code', { header: 'Kode' }),
  column.accessor('name', {
    header: 'Nama',
    cell: (info) => (
      <TextLink href={`/clients/${info.row.original.id}`}>{info.getValue()}</TextLink>
    ),
  }),
  column.accessor('waNumber', { header: 'WhatsApp' }),
  column.accessor('email', { header: 'Email', cell: (info) => info.getValue() ?? '—' }),
]);

function ClientTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const archived = get('arsip') === 'ya';
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari nama, kode, atau nomor" />
        <SelectFilter
          label="Arsip"
          name="arsip"
          allLabel="Aktif"
          options={[{ value: 'ya', label: 'Diarsipkan' }]}
        />
      </FilterBar>
      <DataTable
        label="Daftar klien"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          clientListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(archived ? { archived } : {}),
          })
        }
      />
    </>
  );
}

export function ClientsPage() {
  const router = useRouter();
  return (
    <RequirePermission module="crm_clients">
      <PageHeader
        title="Clients"
        description="Data klien dan kontaknya."
        actions={
          <Can module="crm_clients" action="C">
            <FormDialog
              trigger={<Button>Tambah klien</Button>}
              title="Tambah klien"
              fields={CLIENT_FIELDS}
              submitLabel="Simpan"
              successMessage="Klien ditambahkan"
              invalidate={[clientKeys.lists()]}
              onSubmit={async (values) => {
                const client = await createClient(clientBody(values));
                router.push(`/clients/${client.id}`);
              }}
            />
          </Can>
        }
      />
      <Suspense>
        <ClientTable />
      </Suspense>
    </RequirePermission>
  );
}
