'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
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
  const invalidate = [inquiryKeys.all];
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

/** `related`: bagian dari fitur lain (mis. DP), dipasang oleh halaman. */
export function InquiryDetail({
  id,
  related,
  whenLoaded,
}: {
  id: string;
  related?: ReactNode;
  /** Bagian fitur lain yang bergantung pada data inquiry. */
  whenLoaded?: (inquiry: Inquiry) => ReactNode;
}) {
  const inquiry = useQuery(inquiryQuery(id));

  return (
    <RequirePermission module="inquiry">
      <QueryState query={inquiry}>
        {(data) => (
          <>
            <PageHeader
              title={data.code}
              description={data.client.name}
              actions={<Actions data={data} />}
            />
            <Section title="Rincian">
              <Details
                items={[
                  [
                    'Klien',
                    <TextLink key="client" href={`/clients/${data.client.id}`}>
                      {data.client.name}
                    </TextLink>,
                  ],
                  ['Ditangani oleh', data.handledBy?.fullName],
                  [
                    'Paket diminati',
                    data.package
                      ? `${data.package.name} (v${String(data.package.versionNo)})`
                      : null,
                  ],
                  ['Tanggal acara', formatDate(data.requestedDate)],
                  ['Lokasi', data.requestedLocation],
                  ['Catatan', data.notes],
                  ['Alasan ditutup', data.closeReason],
                  ['Dicatat', formatDateTime(data.createdAt)],
                ]}
              />
            </Section>
            {whenLoaded?.(data)}
            {related}
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
