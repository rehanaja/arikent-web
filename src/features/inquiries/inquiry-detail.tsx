'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { ReassignDialog } from '@/components/common/reassign-dialog';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';
import { formatDate, formatDateTime } from '@/lib/format';

import {
  archiveInquiry,
  changeInquiryStatus,
  type Inquiry,
  inquiryKeys,
  inquiryQuery,
  packageOptionsQuery,
  updateInquiry,
} from './api';
import { inquiryBody, inquiryFields } from './inquiry-fields';
import { InquiryStatusBadge } from './inquiry-status';

function Actions({ data }: { data: Inquiry }) {
  const canEdit = useCan('inquiry', 'E');
  const canArchive = useCan('inquiry', 'D');
  const canSeePackages = useCan('packages', 'V');
  const packages = useQuery({ ...packageOptionsQuery, enabled: canSeePackages });
  const open = data.status !== 'Dikonversi' && data.status !== 'Ditutup' && !data.archivedAt;
  const invalidate = [inquiryKeys.all, activityHistoryKeys.all];
  const next =
    data.status === 'Baru'
      ? ('Ditindaklanjuti' as const)
      : data.status === 'Ditindaklanjuti'
        ? ('Menunggu DP' as const)
        : null;

  return (
    <>
      <InquiryStatusBadge status={data.status} />
      {open && canEdit ? (
        <>
          {next ? (
            <FormDialog
              trigger={<ActionButton variant="default">Tandai {next}</ActionButton>}
              title={`Ubah status menjadi ${next}?`}
              submitLabel="Ubah status"
              invalidate={invalidate}
              onSubmit={() => changeInquiryStatus(data.id, { status: next })}
            />
          ) : null}
          <FormDialog
            trigger={<ActionButton>Ubah</ActionButton>}
            title="Ubah inquiry"
            fields={inquiryFields(packages.data ?? [])}
            initial={{
              packageVersionId: data.package?.versionId ?? '',
              requestedDate: data.requestedDate ?? '',
              requestedLocation: data.requestedLocation ?? '',
              requestedLocationMapUrl: data.requestedLocationMapUrl ?? '',
              notes: data.notes ?? '',
            }}
            submitLabel="Simpan"
            invalidate={invalidate}
            onSubmit={(values) => updateInquiry(data.id, inquiryBody(values))}
          />
          <FormDialog
            trigger={<ActionButton>Tutup inquiry</ActionButton>}
            title="Tutup inquiry"
            description="Inquiry yang ditutup tidak bisa dibuka lagi."
            fields={[
              {
                name: 'closeReason',
                label: 'Alasan',
                kind: 'textarea',
                required: true,
                max: 300,
              },
            ]}
            submitLabel="Tutup inquiry"
            destructive
            invalidate={invalidate}
            onSubmit={(values) =>
              changeInquiryStatus(data.id, {
                status: 'Ditutup',
                closeReason: values.text('closeReason'),
              })
            }
          />
        </>
      ) : null}
      {canArchive && !data.archivedAt ? (
        <FormDialog
          trigger={<ActionButton>Arsipkan</ActionButton>}
          title="Arsipkan inquiry?"
          submitLabel="Arsipkan"
          destructive
          successMessage="Inquiry diarsipkan"
          invalidate={invalidate}
          onSubmit={() => archiveInquiry(data.id)}
        />
      ) : null}
    </>
  );
}

export function InquiryDetail({
  id,
  whenLoaded,
}: {
  id: string;
  /** Bagian dari fitur lain (mis. DP), dipasang oleh halaman. */
  whenLoaded?: (inquiry: Inquiry) => ReactNode;
}) {
  const inquiry = useQuery(inquiryQuery(id));
  const canEdit = useCan('inquiry', 'E');
  const canSeeClients = useCan('crm_clients', 'V');

  return (
    <RequirePermission module="inquiry">
      <QueryState query={inquiry}>
        {(data) => {
          const open =
            data.status !== 'Dikonversi' && data.status !== 'Ditutup' && !data.archivedAt;
          return (
            <>
              <PageHeader
                title={data.code}
                description={data.client.name}
                actions={<Actions data={data} />}
              />
              <AttributionBar
                createdBy={data.createdBy}
                createdAt={data.createdAt}
                handledBy={data.handledBy}
                showPic
                updatedBy={data.updatedBy}
                updatedAt={data.updatedAt}
                reassignSlot={
                  open && canEdit ? (
                    <ReassignDialog
                      kind="inquiry"
                      recordId={data.id}
                      recordCode={data.code}
                      currentHandlerId={data.handledBy?.id}
                      currentHandlerName={data.handledBy?.fullName}
                      invalidateKeys={[inquiryKeys.all]}
                    />
                  ) : null
                }
              />
              <Section title="Rincian">
                <Details
                  items={[
                    [
                      'Klien',
                      canSeeClients ? (
                        <TextLink key="client" href={`/clients/${data.client.id}`}>
                          {data.client.name}
                        </TextLink>
                      ) : (
                        data.client.name
                      ),
                    ],
                    ['Ditangani oleh', data.handledBy?.fullName],
                    [
                      'Paket diminati',
                      data.package
                        ? `${data.package.name} (v${String(data.package.versionNo)})`
                        : null,
                    ],
                    ['Tanggal acara', formatDate(data.requestedDate)],
                    [
                      'Lokasi',
                      data.requestedLocation || data.requestedLocationMapUrl ? (
                        <div key="location" className="flex flex-col items-start gap-1.5">
                          {data.requestedLocation ? <span>{data.requestedLocation}</span> : null}
                          <NavigateMapsButton
                            locationMapUrl={data.requestedLocationMapUrl}
                            location={data.requestedLocation}
                            size="xs"
                            showSourceHint
                          />
                        </div>
                      ) : null,
                    ],
                    ['Catatan', data.notes],
                    ['Alasan ditutup', data.closeReason],
                    ['Dicatat', formatDateTime(data.createdAt)],
                  ]}
                />
              </Section>
              {whenLoaded?.(data)}
              <ActivityHistorySection objectType="inquiry" objectId={data.id} />
            </>
          );
        }}
      </QueryState>
    </RequirePermission>
  );
}
