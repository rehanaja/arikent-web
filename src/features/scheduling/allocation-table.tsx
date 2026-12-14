'use client';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import { type Allocation, allocationKeys, releaseAllocation } from './api';

export const RESOURCE_LABELS: Record<Allocation['resourceType'], string> = {
  talent: 'Talent',
  crew: 'Crew',
  asset: 'Aset',
  operator: 'Operator',
};

export function AllocationTable({
  rows,
  showEvent = true,
}: {
  rows: Allocation[];
  showEvent?: boolean;
}) {
  const canRelease = useCan('scheduling', 'D');
  const canSeeBooking = useCan('booking', 'V');
  return (
    <ListTable
      label="Alokasi resource"
      rows={rows}
      rowKey={(row) => row.id}
      empty="Belum ada alokasi."
      columns={[
        {
          header: 'Resource',
          cell: (row) => `${row.resourceName} (${RESOURCE_LABELS[row.resourceType]})`,
        },
        ...(showEvent
          ? [
              {
                header: 'Acara',
                cell: (row: Allocation) =>
                  canSeeBooking ? (
                    <TextLink href={`/bookings/${row.event.bookingId}`}>{row.event.title}</TextLink>
                  ) : (
                    row.event.title
                  ),
              },
            ]
          : []),
        { header: 'Mulai', cell: (row) => formatDateTime(row.event.startsAt) },
        {
          header: 'Status',
          cell: (row) => {
            if (row.releasedAt) return <StatusBadge tone="neutral" label="Dilepas" />;
            if (row.overrideReason) return <StatusBadge tone="error" label="Override bentrok" />;
            if (row.incomplete) return <StatusBadge tone="neutral" label="Belum Lengkap" />;
            return <StatusBadge tone="success" label="Teralokasi" />;
          },
        },
        {
          header: 'Aksi',
          cell: (row) =>
            canRelease && !row.releasedAt ? (
              <FormDialog
                trigger={
                  <ActionButton aria-label={`Lepas ${row.resourceName}`}>Lepas</ActionButton>
                }
                title={`Lepas ${row.resourceName} dari acara?`}
                submitLabel="Lepas"
                destructive
                invalidate={[allocationKeys.all, ['events']]}
                onSubmit={() => releaseAllocation(row.id)}
              />
            ) : null,
        },
      ]}
    />
  );
}
