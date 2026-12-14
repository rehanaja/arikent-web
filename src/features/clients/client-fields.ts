import type { FieldSpec, FormValues } from '@/components/common/form/fields';

export const CLIENT_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
  { name: 'waNumber', label: 'Nomor WhatsApp', kind: 'tel', required: true, max: 30 },
  { name: 'email', label: 'Email', kind: 'email' },
  { name: 'address', label: 'Alamat', kind: 'textarea', max: 300 },
  { name: 'notes', label: 'Catatan', kind: 'textarea', max: 1000 },
];

export const clientBody = (values: FormValues) => ({
  name: values.text('name'),
  waNumber: values.text('waNumber'),
  email: values.optional('email'),
  address: values.optional('address'),
  notes: values.optional('notes'),
});
