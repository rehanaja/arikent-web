'use client';

import { Suspense } from 'react';

import { DataTable } from '@/components/common/data-table';
import { FilterBar, SelectFilter, toOptions } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { DOWN_PAYMENT_STATUSES, downPaymentListQuery } from './api';
import { downPaymentColumns } from './down-payment-parts';

function DownPaymentTable() {
  const { get } = useFilterParams();
  const status = DOWN_PAYMENT_STATUSES.find((item) => item === get('status'));
  return (
    <>
      <FilterBar>
        <SelectFilter label="Status" name="status" options={toOptions(DOWN_PAYMENT_STATUSES)} />
      </FilterBar>
      <DataTable
        label="Daftar DP"
        columns={downPaymentColumns}
        getRowId={(row) => row.id}
        query={(params) => downPaymentListQuery({ ...params, ...(status ? { status } : {}) })}
      />
    </>
  );
}

export function DownPaymentsPage() {
  return (
    <RequirePermission module="payment_tracking">
      <PageHeader title="DP" description="Dicatat dari halaman inquiry, divalidasi di sini." />
      <Suspense>
        <DownPaymentTable />
      </Suspense>
    </RequirePermission>
  );
}
