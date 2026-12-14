'use client';

import { Suspense } from 'react';

import { DataTable } from '@/components/common/data-table';
import { FilterBar, SelectFilter, toOptions } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { TextLink } from '@/components/common/text-link';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { PAYMENT_KINDS, PAYMENT_STATUSES, paymentListQuery } from './api';
import { paymentColumns } from './payment-parts';

function PaymentTable() {
  const { get } = useFilterParams();
  const status = PAYMENT_STATUSES.find((item) => item === get('status'));
  const kind = PAYMENT_KINDS.find((item) => item === get('jenis'));
  return (
    <>
      <FilterBar>
        <SelectFilter label="Jenis" name="jenis" options={toOptions(PAYMENT_KINDS)} />
        <SelectFilter label="Status" name="status" options={toOptions(PAYMENT_STATUSES)} />
      </FilterBar>
      <DataTable
        label="Daftar pembayaran"
        columns={paymentColumns}
        getRowId={(row) => row.id}
        query={(params) =>
          paymentListQuery({
            ...params,
            ...(status ? { status } : {}),
            ...(kind ? { kind } : {}),
          })
        }
      />
    </>
  );
}

export function PaymentsPage() {
  return (
    <RequirePermission module="payment_tracking">
      <PageHeader
        title="Payment Tracking"
        description={
          <>
            Semua uang masuk dan keluar dari klien. DP dikelola di{' '}
            <TextLink href="/down-payments">halaman DP</TextLink>.
          </>
        }
      />
      <Suspense>
        <PaymentTable />
      </Suspense>
    </RequirePermission>
  );
}
