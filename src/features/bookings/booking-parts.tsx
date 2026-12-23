import type { FieldSpec } from '@/components/common/form/fields';
import { StatusBadge } from '@/components/common/status-badge';

import type { BookingStatus } from './api';

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const tone = status === 'Cancelled' ? 'error' : status === 'Completed' ? 'success' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

export const TIMEZONE_FIELD: FieldSpec = {
  name: 'timezone',
  label: 'Zona waktu',
  kind: 'select',
  required: true,
  options: [
    { value: 'Asia/Jakarta', label: 'WIB' },
    { value: 'Asia/Makassar', label: 'WITA' },
    { value: 'Asia/Jayapura', label: 'WIT' },
  ],
};

export const SCHEDULE_FIELDS: FieldSpec[] = [
  { name: 'startsAt', label: 'Mulai', kind: 'datetime', required: true },
  { name: 'endsAt', label: 'Selesai', kind: 'datetime', required: true },
  TIMEZONE_FIELD,
  { name: 'location', label: 'Lokasi', kind: 'text', max: 200 },
  {
    name: 'locationMapUrl',
    label: 'Tautan Google Maps (opsional)',
    description: 'Tempel tautan Share Location dari Google Maps (https://maps.app.goo.gl/...)',
    kind: 'text',
    max: 500,
  },
];
