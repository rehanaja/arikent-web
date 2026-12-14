'use client';

import { ListTable } from '@/components/common/list-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';

import type { UsageStatus, VendorUsage } from './api';

export function UsageStatusBadge({ status }: { status: UsageStatus }) {
  const tone = status === 'Terpenuhi' ? 'success' : status === 'Dibatalkan' ? 'error' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

export function UsageTable({ rows }: { rows: VendorUsage[] }) {
  return (
    <ListTable
      label="Pemakaian vendor"
      rows={rows}
      rowKey={(row) => row.id}
      empty="Belum ada pemakaian vendor."
      columns={[
        {
          header: 'Vendor',
          cell: (row) => <TextLink href={`/vendor-usages/${row.id}`}>{row.vendorName}</TextLink>,
        },
        { header: 'Layanan', cell: (row) => row.description },
        { header: 'Acara', cell: (row) => row.eventTitle },
        { header: 'Status', cell: (row) => <UsageStatusBadge status={row.status} /> },
      ]}
    />
  );
}
