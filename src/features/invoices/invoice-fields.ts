import type { FieldSpec, FormValues } from '@/components/common/form/fields';

import type { InvoiceVersion } from './api';

export const DRAFT_FIELDS: FieldSpec[] = [
  {
    name: 'items',
    label: 'Item',
    rowLabel: 'Item',
    addLabel: 'Tambah item',
    kind: 'list',
    required: true,
    fields: [
      { name: 'description', label: 'Uraian', kind: 'text', required: true, max: 200 },
      { name: 'qty', label: 'Jumlah', kind: 'decimal', required: true },
      { name: 'unitPrice', label: 'Harga satuan (rupiah)', kind: 'money', required: true },
    ],
  },
  { name: 'discount', label: 'Diskon (rupiah)', kind: 'money' },
  { name: 'dueDate', label: 'Jatuh tempo', kind: 'date' },
];

export const draftBody = (values: FormValues) => ({
  items: values.rows('items').map((row) => ({
    description: row.text('description'),
    qty: row.decimal('qty'),
    unitPrice: row.number('unitPrice'),
  })),
  discount: values.maybeNumber('discount') ?? 0,
  dueDate: values.optional('dueDate'),
});

export const draftInitial = (version: InvoiceVersion) => ({
  items: version.items.map((item) => ({
    description: item.description,
    qty: String(item.qty),
    unitPrice: String(item.unitPrice),
  })),
  discount: version.discount,
  dueDate: version.dueDate ?? '',
});
