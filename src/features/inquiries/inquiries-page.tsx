'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Suspense } from 'react';

import { DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter, toOptions } from '@/components/common/filters';
import { FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { Button } from '@/components/ui/button';
import { clientLookup } from '@/features/clients';
import { Can, useCan } from '@/lib/auth';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  createInquiry,
  INQUIRY_STATUSES,
  inquiryKeys,
  inquiryListQuery,
  packageOptionsQuery,
} from './api';
import { inquiryColumns } from './inquiry-columns';
import { inquiryBody, inquiryFields } from './inquiry-fields';

function InquiryTable() {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const status = INQUIRY_STATUSES.find((item) => item === get('status'));
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari kode atau klien" />
        <SelectFilter label="Status" name="status" options={toOptions(INQUIRY_STATUSES)} />
      </FilterBar>
      <DataTable
        label="Daftar inquiry"
        columns={inquiryColumns}
        getRowId={(row) => row.id}
        query={(params) =>
          inquiryListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(status ? { status } : {}),
          })
        }
      />
    </>
  );
}

export function InquiriesPage() {
  const router = useRouter();
  const canSeePackages = useCan('packages', 'V');
  const packages = useQuery({ ...packageOptionsQuery, enabled: canSeePackages });

  return (
    <RequirePermission module="inquiry">
      <PageHeader
        title="Inquiry"
        description="Permintaan acara sebelum menjadi booking."
        actions={
          <Can module="inquiry" action="C">
            <FormDialog
              trigger={<Button>Tambah inquiry</Button>}
              title="Tambah inquiry"
              fields={[
                {
                  name: 'clientId',
                  label: 'Klien',
                  kind: 'lookup',
                  required: true,
                  source: clientLookup,
                },
                ...inquiryFields(packages.data ?? []),
              ]}
              submitLabel="Simpan"
              successMessage="Inquiry dicatat"
              invalidate={[inquiryKeys.lists()]}
              onSubmit={async (values) => {
                const inquiry = await createInquiry({
                  clientId: values.text('clientId'),
                  ...inquiryBody(values),
                });
                router.push(`/inquiries/${inquiry.id}`);
              }}
            />
          </Can>
        }
      />
      <Suspense>
        <InquiryTable />
      </Suspense>
    </RequirePermission>
  );
}
