'use client';

import { Details } from '@/components/common/details';
import { type FieldSpec, zonedLocal } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { Section } from '@/components/common/section';
import { useCan, useIsOwnScope } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import { type EventDetail, eventKeys, updateOperations } from './api';

const FIELDS: FieldSpec[] = [
  { name: 'loadingAt', label: 'Waktu loading', kind: 'datetime' },
  { name: 'technicalRundown', label: 'Rundown teknis', kind: 'textarea', max: 4000 },
  { name: 'musicFormat', label: 'Format musik', kind: 'text', max: 200 },
  { name: 'technicalNeeds', label: 'Kebutuhan teknis', kind: 'textarea', max: 2000 },
  { name: 'contactName', label: 'Nama kontak di lokasi', kind: 'text', max: 120 },
  { name: 'contactPhone', label: 'Telepon kontak', kind: 'tel', max: 30 },
  {
    name: 'locationMapUrl',
    label: 'Tautan Google Maps (opsional)',
    description:
      'Tempel tautan Share Location Google Maps agar Operator langsung diarahkan ke titik lokasi.',
    kind: 'text',
    max: 500,
  },
  { name: 'operatorsNeeded', label: 'Operator dibutuhkan', kind: 'integer' },
  { name: 'talentCrewNeeded', label: 'Talent dan crew dibutuhkan', kind: 'integer' },
  { name: 'teardownDoneAt', label: 'Bongkar dan pulang selesai', kind: 'datetime' },
];

export function OperationsSection({ event }: { event: EventDetail }) {
  const isOwnScope = useIsOwnScope();
  const canEdit = useCan('event_operations', 'E') && !isOwnScope;
  const ops = event.operations;
  const zone = event.timezone;

  return (
    <Section
      title="Operasional"
      description="Waktu ditampilkan dalam WIB."
      actions={
        canEdit && event.status !== 'Cancelled' ? (
          <FormDialog
            trigger={<ActionButton>Ubah data operasional</ActionButton>}
            title="Data operasional"
            fields={FIELDS.map((field) =>
              field.kind === 'datetime' ? { ...field, label: `${field.label} (${zone})` } : field,
            )}
            initial={{
              loadingAt: zonedLocal(ops.loadingAt, zone),
              technicalRundown: ops.technicalRundown ?? '',
              musicFormat: ops.musicFormat ?? '',
              technicalNeeds: ops.technicalNeeds ?? '',
              contactName: ops.contactName ?? '',
              contactPhone: ops.contactPhone ?? '',
              locationMapUrl: event.locationMapUrl ?? '',
              operatorsNeeded: ops.operatorsNeeded ?? '',
              talentCrewNeeded: ops.talentCrewNeeded ?? '',
              teardownDoneAt: zonedLocal(ops.teardownDoneAt, zone),
            }}
            submitLabel="Simpan"
            invalidate={[eventKeys.all]}
            onSubmit={(values) =>
              updateOperations(event.eventId, {
                loadingAt: values.dateTime('loadingAt', zone) ?? null,
                technicalRundown: values.optional('technicalRundown'),
                musicFormat: values.optional('musicFormat'),
                technicalNeeds: values.optional('technicalNeeds'),
                contactName: values.optional('contactName'),
                contactPhone: values.optional('contactPhone'),
                locationMapUrl: values.optional('locationMapUrl'),
                operatorsNeeded: values.optionalNumber('operatorsNeeded'),
                talentCrewNeeded: values.optionalNumber('talentCrewNeeded'),
                teardownDoneAt: values.dateTime('teardownDoneAt', zone) ?? null,
              })
            }
          />
        ) : null
      }
    >
      <Details
        items={[
          ['Loading', formatDateTime(ops.loadingAt)],
          ['Format musik', ops.musicFormat],
          ['Rundown teknis', ops.technicalRundown],
          ['Kebutuhan teknis', ops.technicalNeeds],
          ['Kontak lokasi', ops.contactName],
          ['Telepon', ops.contactPhone],
          [
            'Navigasi lokasi',
            event.locationMapUrl || event.location ? (
              <NavigateMapsButton
                key="nav"
                locationMapUrl={event.locationMapUrl}
                location={event.location}
                size="xs"
                showSourceHint
              />
            ) : (
              'Lokasi belum diisi'
            ),
          ],
          ['Operator dibutuhkan', ops.operatorsNeeded],
          ['Talent/crew dibutuhkan', ops.talentCrewNeeded],
          ['Mulai aktual', formatDateTime(ops.actualStartAt)],
          ['Selesai aktual', formatDateTime(ops.actualEndAt)],
          ['Bongkar selesai', formatDateTime(ops.teardownDoneAt)],
        ]}
      />
    </Section>
  );
}
