'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { Details } from '@/components/common/details';
import { DateFilter, FilterBar } from '@/components/common/filters';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { reportExportUrl, reportQuery } from './api';

function Report() {
  const { get } = useFilterParams();
  const canExport = useCan('financial_reports', 'X');
  const from = get('dari');
  const to = get('sampai');
  const period = { ...(from ? { from } : {}), ...(to ? { to } : {}) };
  const report = useQuery(reportQuery(period));

  return (
    <>
      <FilterBar>
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
        {canExport ? (
          <Button asChild variant="outline">
            <a href={reportExportUrl(period)} download>
              Ekspor CSV
            </a>
          </Button>
        ) : null}
      </FilterBar>
      <QueryState query={report}>
        {(data) => (
          <>
            <Section title="Ringkasan" description="Hanya transaksi tervalidasi.">
              <Details
                items={[
                  ['Pemasukan bruto', formatRupiah(data.grossIncome)],
                  ['Refund', formatRupiah(data.refunds)],
                  ['Pengeluaran', formatRupiah(data.operatingExpense)],
                  ['Bersih', formatRupiah(data.net)],
                ]}
              />
            </Section>
            <Section title="Realisasi per kelompok">
              <ListTable
                label="Realisasi per kelompok"
                rows={data.groups}
                rowKey={(row) => row.group}
                columns={[
                  { header: 'Kelompok', cell: (row) => row.group },
                  { header: 'Masuk', cell: (row) => formatRupiah(row.income), align: 'right' },
                  { header: 'Refund', cell: (row) => formatRupiah(row.refund), align: 'right' },
                  { header: 'Keluar', cell: (row) => formatRupiah(row.expense), align: 'right' },
                ]}
              />
            </Section>
            <Section title="Belum tervalidasi" description="Tidak ikut dalam angka di atas.">
              <ListTable
                label="Belum tervalidasi"
                rows={data.unvalidated}
                rowKey={(row) => row.status}
                empty="Semua transaksi sudah tervalidasi."
                columns={[
                  { header: 'Status', cell: (row) => row.status },
                  { header: 'Jumlah', cell: (row) => row.count, align: 'right' },
                  { header: 'Nominal', cell: (row) => formatRupiah(row.amount), align: 'right' },
                ]}
              />
            </Section>
          </>
        )}
      </QueryState>
    </>
  );
}

export function ReportPage() {
  return (
    <RequirePermission module="financial_reports">
      <PageHeader title="Financial Reports" />
      <Suspense>
        <Report />
      </Suspense>
    </RequirePermission>
  );
}
