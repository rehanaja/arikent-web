'use client';

import { useQuery } from '@tanstack/react-query';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { zonedLocal } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import {
  approveUsage,
  cancelUsage,
  confirmUsageSchedule,
  fulfillUsage,
  orderUsage,
  usageKeys,
  usageQuery,
  type VendorUsage,
} from './api';
import { UsageStatusBadge } from './usage-parts';

const invalidate = [usageKeys.all, activityHistoryKeys.all];

function Step({ label, run }: { label: string; run: () => Promise<unknown> }) {
  return (
    <FormDialog
      trigger={<ActionButton variant="default">{label}</ActionButton>}
      title={`${label} pemakaian vendor ini?`}
      submitLabel={label}
      invalidate={invalidate}
      onSubmit={run}
    />
  );
}

function Actions({ data }: { data: VendorUsage }) {
  const canApprove = useCan('vendor_usage', 'A');
  const canEdit = useCan('vendor_usage', 'E');
  const open = data.status !== 'Terpenuhi' && data.status !== 'Dibatalkan';

  return (
    <>
      <UsageStatusBadge status={data.status} />
      {canApprove && data.status === 'Diajukan' ? (
        <Step label="Setujui" run={() => approveUsage(data.id)} />
      ) : null}
      {canEdit && data.status === 'Disetujui' ? (
        <Step label="Tandai dipesan" run={() => orderUsage(data.id)} />
      ) : null}
      {canEdit && data.status === 'Dipesan' ? (
        <Step label="Tandai terpenuhi" run={() => fulfillUsage(data.id)} />
      ) : null}
      {canEdit && open && data.scheduleChanged ? (
        <FormDialog
          trigger={<ActionButton>Konfirmasi jadwal</ActionButton>}
          title="Konfirmasi jadwal ke vendor"
          description="Jadwal acara berubah. Catat waktu yang sudah disepakati vendor."
          fields={[
            { name: 'startsAt', label: 'Mulai (WIB)', kind: 'datetime', required: true },
            { name: 'endsAt', label: 'Selesai (WIB)', kind: 'datetime', required: true },
          ]}
          initial={{ startsAt: zonedLocal(data.startsAt), endsAt: zonedLocal(data.endsAt) }}
          submitLabel="Konfirmasi"
          invalidate={invalidate}
          onSubmit={(values) =>
            confirmUsageSchedule(data.id, {
              startsAt: values.dateTime('startsAt') ?? '',
              endsAt: values.dateTime('endsAt') ?? '',
            })
          }
        />
      ) : null}
      {canEdit && open ? (
        <FormDialog
          trigger={<ActionButton>Batalkan</ActionButton>}
          title="Batalkan pemakaian vendor"
          fields={[{ name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 }]}
          submitLabel="Batalkan"
          destructive
          invalidate={invalidate}
          onSubmit={(values) => cancelUsage(data.id, values.text('reason'))}
        />
      ) : null}
    </>
  );
}

export function VendorUsageDetail({ id }: { id: string }) {
  const detail = useQuery(usageQuery(id));
  const canSeeBooking = useCan('booking', 'V');

  return (
    <RequirePermission module="vendor_usage">
      <QueryState query={detail}>
        {(data) => (
          <>
            <PageHeader
              title={data.vendorName}
              description={data.eventTitle}
              actions={<Actions data={data} />}
            />
            <AttributionBar
              createdBy={data.createdBy}
              createdAt={data.createdAt}
              updatedBy={data.updatedBy}
              updatedAt={data.updatedAt}
            />
            <Section title="Rincian">
              <Details
                items={[
                  ['Layanan', data.description],
                  ['Kebutuhan teknis', data.technicalNeeds],
                  [
                    'Booking',
                    canSeeBooking ? (
                      <TextLink key="booking" href={`/bookings/${data.bookingId}`}>
                        {data.bookingCode}
                      </TextLink>
                    ) : (
                      data.bookingCode
                    ),
                  ],
                  ['Mulai', formatDateTime(data.startsAt)],
                  ['Selesai', formatDateTime(data.endsAt)],
                  ['Jadwal', data.scheduleChanged ? 'Perlu dikonfirmasi ulang' : 'Sesuai acara'],
                  ['Disetujui oleh', data.approvedByName],
                  ['Alasan batal', data.cancelReason],
                ]}
              />
            </Section>
            <ActivityHistorySection objectType="vendor_usage" objectId={data.id} />
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
