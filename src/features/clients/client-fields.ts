import { toOptions } from '@/components/common/filters';
import type { FieldSpec, FormValues } from '@/components/common/form/fields';

import { CLIENT_TYPES, type ClientType } from './api';

export const CLIENT_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
  { name: 'clientType', label: 'Tipe klien', kind: 'select', options: toOptions(CLIENT_TYPES) },
  { name: 'waNumber', label: 'Nomor WhatsApp', kind: 'tel', required: true, max: 30 },
  { name: 'email', label: 'Email', kind: 'email' },
  { name: 'address', label: 'Alamat', kind: 'textarea', max: 300 },
  { name: 'notes', label: 'Catatan', kind: 'textarea', max: 1000 },
];

export const clientBody = (values: FormValues) => ({
  name: values.text('name'),
  clientType: values.optional('clientType') as ClientType | null,
  waNumber: values.text('waNumber'),
  email: values.optional('email'),
  address: values.optional('address'),
  notes: values.optional('notes'),
});
