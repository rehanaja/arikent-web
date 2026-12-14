'use client';

import { Suspense } from 'react';

import { DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { invoiceListQuery } from './api';
import { invoiceColumns } from './invoice-parts';

function InvoiceTable() {
  const search = useFilterParams().get('search').trim();
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari nomor atau klien" />
      </FilterBar>
      <DataTable
        label="Daftar invoice"
        columns={invoiceColumns}
        getRowId={(row) => row.id}
        query={(params) => invoiceListQuery({ ...params, ...(search ? { search } : {}) })}
      />
    </>
  );
}

export function InvoicesPage() {
  return (
    <RequirePermission module="invoice">
      <PageHeader title="Invoice" description="Dibuat dari halaman booking." />
      <Suspense>
        <InvoiceTable />
      </Suspense>
    </RequirePermission>
  );
}
