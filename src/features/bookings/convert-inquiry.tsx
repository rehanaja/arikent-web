'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import { bookingKeys, convertInquiry, convertPackagesQuery } from './api';
import { SCHEDULE_FIELDS, TIMEZONE_FIELD } from './booking-parts';

function Convert({ inquiryId }: { inquiryId: string }) {
  const router = useRouter();
  const packages = useQuery(convertPackagesQuery);

  return (
    <Section
      title="Konversi ke booking"
      description="Butuh DP yang sudah divalidasi Owner."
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
                  options: packages.data ?? [],
                },
                { name: 'title', label: 'Judul acara', kind: 'text', max: 200 },
                ...SCHEDULE_FIELDS.filter((field) => field !== TIMEZONE_FIELD),
                { ...TIMEZONE_FIELD, required: false, label: 'Zona waktu (kosong: WIB)' },
              ],
            },
          ]}
          submitLabel="Buat booking"
          successMessage="Booking dibuat"
          invalidate={[bookingKeys.all, ['inquiries']]}
          onSubmit={async (values) => {
            const booking = await convertInquiry(inquiryId, {
              events: values.rows('events').map((row) => {
                const timezone = (row.maybe('timezone') ?? 'Asia/Jakarta') as 'Asia/Jakarta';
                const title = row.maybe('title');
                const location = row.maybe('location');
                return {
                  packageVersionId: row.text('packageVersionId'),
                  startsAt: row.dateTime('startsAt', timezone) ?? '',
                  endsAt: row.dateTime('endsAt', timezone) ?? '',
                  timezone,
                  ...(title ? { title } : {}),
                  ...(location ? { location } : {}),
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
  const allowed = useCan('booking', 'C');
  return allowed && status === 'Menunggu DP' ? <Convert inquiryId={inquiryId} /> : null;
}
