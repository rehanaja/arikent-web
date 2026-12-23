import type { Option } from '@/components/common/filters';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';

export const inquiryFields = (packages: Option[]): FieldSpec[] => [
  { name: 'packageVersionId', label: 'Paket diminati', kind: 'select', options: packages },
  { name: 'requestedDate', label: 'Tanggal acara', kind: 'date' },
  { name: 'requestedLocation', label: 'Lokasi acara', kind: 'text', max: 200 },
  {
    name: 'requestedLocationMapUrl',
    label: 'Tautan Google Maps (opsional)',
    description: 'Tempel tautan Share Location dari Google Maps (https://maps.app.goo.gl/...)',
    kind: 'text',
    max: 500,
  },
  { name: 'notes', label: 'Catatan', kind: 'textarea', max: 1000 },
];

export const inquiryBody = (values: FormValues) => ({
  packageVersionId: values.optional('packageVersionId'),
  requestedDate: values.optional('requestedDate'),
  requestedLocation: values.optional('requestedLocation'),
  requestedLocationMapUrl: values.optional('requestedLocationMapUrl'),
  notes: values.optional('notes'),
});
