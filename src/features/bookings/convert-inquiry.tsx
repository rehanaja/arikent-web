'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { Section } from '@/components/common/section';
import { inquiryQuotationsQuery } from '@/features/quotations';
import { useCan, useCapability } from '@/lib/auth';

import { bookingKeys, convertInquiry, convertPackagesQuery } from './api';
import { SCHEDULE_FIELDS, TIMEZONE_FIELD } from './booking-parts';

function Convert({ inquiryId }: { inquiryId: string }) {
  const router = useRouter();
  const canSeePackages = useCan('packages', 'V');
  const packages = useQuery({ ...convertPackagesQuery, enabled: canSeePackages });
  const quotations = useQuery(inquiryQuotationsQuery(inquiryId));

  const acceptedQuotation = (quotations.data ?? []).find(
    (q) => q.status === 'Accepted' && q.acceptedVersionId,
  );
  const acceptedVersion = acceptedQuotation?.versions.find(
    (v) => v.id === acceptedQuotation.acceptedVersionId,
  );

  const packageOptions = (() => {
    const base = packages.data ?? [];
    if (acceptedVersion && !base.some((opt) => opt.value === acceptedVersion.packageVersionId)) {
      const snap: Record<string, unknown> = acceptedVersion.packageSnapshot;
      const name = typeof snap.name === 'string' ? snap.name : 'Paket Quotation';
      return [
        {
          value: acceptedVersion.packageVersionId,
          label: `${name} (Snapshot ${acceptedQuotation?.code ?? ''})`,
        },
        ...base,
      ];
    }
    return base;
  })();

  return (
    <Section
      title="Konversi ke booking"
      description={
        acceptedQuotation && acceptedVersion
          ? `Butuh DP yang sudah divalidasi Owner. Akan menautkan snapshot ${acceptedQuotation.code} v${String(acceptedVersion.versionNo)}.`
          : 'Butuh DP yang sudah divalidasi Owner.'
      }
      actions={
        <FormDialog
          trigger={<ActionButton variant="default">Konversi</ActionButton>}
          title="Konversi menjadi booking"
          fields={[
            {
              name: 'events',
              label: 'Acara',
              rowLabel: 'Acara',
              addLabel: 'Tambah acara',
              kind: 'list',
              required: true,
              fields: [
                {
                  name: 'packageVersionId',
                  label: 'Paket',
                  kind: 'select',
                  required: true,
                  options: packageOptions,
                },
                { name: 'title', label: 'Judul acara', kind: 'text', max: 200 },
                ...SCHEDULE_FIELDS.filter((field) => field !== TIMEZONE_FIELD),
                { ...TIMEZONE_FIELD, required: false, label: 'Zona waktu (kosong: WIB)' },
              ],
            },
          ]}
          initial={
            acceptedVersion
              ? {
                  events: [{ packageVersionId: acceptedVersion.packageVersionId }],
                }
              : undefined
          }
          submitLabel="Buat booking"
          successMessage="Booking dibuat"
          invalidate={[bookingKeys.all, ['inquiries']]}
          onSubmit={async (values) => {
            const booking = await convertInquiry(inquiryId, {
              ...(acceptedQuotation?.acceptedVersionId
                ? { quotationVersionId: acceptedQuotation.acceptedVersionId }
                : {}),
              events: values.rows('events').map((row) => {
                const timezone = (row.maybe('timezone') ?? 'Asia/Jakarta') as 'Asia/Jakarta';
                const title = row.maybe('title');
                const location = row.maybe('location');
                const locationMapUrl = row.maybe('locationMapUrl');
                return {
                  packageVersionId: row.text('packageVersionId'),
                  startsAt: row.dateTime('startsAt', timezone) ?? '',
                  endsAt: row.dateTime('endsAt', timezone) ?? '',
                  timezone,
                  ...(title ? { title } : {}),
                  ...(location ? { location } : {}),
                  ...(locationMapUrl ? { locationMapUrl } : {}),
                };
              }),
            });
            router.push(`/bookings/${booking.id}`);
          }}
        />
      }
    />
  );
}

export function ConvertInquiry({ inquiryId, status }: { inquiryId: string; status: string }) {
  const canCreateBooking = useCan('booking', 'C');
  const canEditInquiry = useCan('inquiry', 'E');
  const canConvert = useCapability('booking:convert');
  const allowed = canCreateBooking && canEditInquiry && canConvert;
  return allowed && status === 'Menunggu DP' ? <Convert inquiryId={inquiryId} /> : null;
}
