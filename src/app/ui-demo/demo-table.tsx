'use client';

import { queryOptions } from '@tanstack/react-query';
import { useState } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { Button } from '@/components/ui/button';
import type { PaginatedResponse } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { createQueryKeys } from '@/lib/query';
import type { PaginationParams } from '@/lib/url/pagination';

interface DemoRow {
  id: string;
  customer: string;
  packageName: string;
  amount: number;
}

type Scenario = 'data' | 'kosong' | 'gagal';

const demoKeys = createQueryKeys('demo-table');
const column = createDataColumns<DemoRow>();
const columns = column.columns([
  column.accessor('customer', { header: 'Klien' }),
  column.accessor('packageName', { header: 'Paket' }),
  column.accessor('amount', {
    header: 'Nilai',
    cell: (info) => formatRupiah(info.getValue()),
    meta: { align: 'right' },
  }),
]);

// Data contoh di memori, meniru bentuk respons daftar arikent-api.
async function fetchDemo(
  { page, limit }: PaginationParams,
  scenario: Scenario,
): Promise<PaginatedResponse<DemoRow>> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (scenario === 'gagal') throw new Error('Contoh kegagalan');

  const total = scenario === 'kosong' ? 0 : 128;
  const start = (page - 1) * limit;
  const items = Array.from({ length: Math.max(0, Math.min(limit, total - start)) }, (_, index) => {
    const number = start + index + 1;
    return {
      id: String(number),
      customer: `Klien contoh ${String(number)}`,
      packageName: number % 2 ? 'Acoustic trio' : 'Full band',
      amount: 2_500_000 + number * 50_000,
    };
  });
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export function DemoTable() {
  const [scenario, setScenario] = useState<Scenario>('data');

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Skenario tabel" className="flex flex-wrap gap-2">
        {(['data', 'kosong', 'gagal'] as const).map((value) => (
          <Button
            key={value}
            variant={scenario === value ? 'secondary' : 'outline'}
            size="sm"
            aria-pressed={scenario === value}
            onClick={() => {
              setScenario(value);
            }}
          >
            Tabel: {value}
          </Button>
        ))}
      </div>
      <DataTable
        label="Contoh daftar transaksi"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          queryOptions({
            queryKey: demoKeys.list({ ...params, scenario }),
            queryFn: () => fetchDemo(params, scenario),
            retry: false,
          })
        }
      />
    </div>
  );
}
