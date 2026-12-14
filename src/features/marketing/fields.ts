'use client';

import { useQuery } from '@tanstack/react-query';

import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { useCan } from '@/lib/auth';

import {
  campaignOptionsQuery,
  EDITABLE_STATUSES,
  type EditableStatus,
  packageChoicesQuery,
  platformsQuery,
} from './api';

const url: FieldSpec = { name: 'materialUrl', label: 'Tautan materi', kind: 'text', max: 500 };
const notes: FieldSpec = { name: 'notes', label: 'Catatan', kind: 'textarea', max: 2000 };

export function usePlanOptions() {
  const canSeePackages = useCan('packages', 'V');
  const campaigns = useQuery(campaignOptionsQuery);
  const packages = useQuery({ ...packageChoicesQuery, enabled: canSeePackages });
  const platforms = useQuery(platformsQuery);
  return {
    campaigns: campaigns.data ?? [],
    packages: packages.data ?? [],
    platforms: (platforms.data ?? [])
      .filter((item) => item.isActive)
      .map((item) => ({ value: item.id, label: item.name })),
  };
}

type Options = ReturnType<typeof usePlanOptions>;

export function campaignFields(options: Options): FieldSpec[] {
  return [
    { name: 'name', label: 'Nama', kind: 'text', required: true, max: 150 },
    { name: 'objective', label: 'Tujuan', kind: 'textarea', max: 1000 },
    { name: 'startDate', label: 'Mulai', kind: 'date' },
    { name: 'endDate', label: 'Selesai', kind: 'date' },
    { name: 'packageIds', label: 'Paket terkait', kind: 'multiselect', options: options.packages },
    {
      name: 'materials',
      label: 'Materi',
      rowLabel: 'Materi',
      addLabel: 'Tambah materi',
      kind: 'list',
      fields: [
        { name: 'name', label: 'Nama', kind: 'text', required: true, max: 150 },
        { name: 'url', label: 'Tautan', kind: 'text', required: true, max: 500 },
      ],
    },
    notes,
  ];
}

export const campaignBody = (values: FormValues) => ({
  name: values.text('name'),
  objective: values.optional('objective'),
  startDate: values.optional('startDate'),
  endDate: values.optional('endDate'),
  packageIds: values.list('packageIds'),
  materials: values.rows('materials').map((row) => ({
    name: row.text('name'),
    url: row.text('url'),
  })),
  notes: values.optional('notes'),
});

const links = (options: Options): FieldSpec[] => [
  { name: 'campaignId', label: 'Campaign', kind: 'select', options: options.campaigns },
  { name: 'packageId', label: 'Paket', kind: 'select', options: options.packages },
];

const scheduleFields = (options: Options): FieldSpec[] => [
  { name: 'platformId', label: 'Platform', kind: 'select', options: options.platforms },
  { name: 'plannedDate', label: 'Tanggal rencana', kind: 'date' },
  {
    name: 'status',
    label: 'Status',
    kind: 'select',
    required: true,
    options: EDITABLE_STATUSES.map((value) => ({ value, label: value })),
  },
];

export const activityFields = (options: Options): FieldSpec[] => [
  { name: 'name', label: 'Nama', kind: 'text', required: true, max: 150 },
  ...links(options),
  ...scheduleFields(options),
  url,
  notes,
];

export const contentFields = (options: Options): FieldSpec[] => [
  { name: 'title', label: 'Judul', kind: 'text', required: true, max: 150 },
  ...links(options),
  ...scheduleFields(options).map((field) =>
    field.name === 'plannedDate' ? { ...field, required: true } : field,
  ),
  url,
  notes,
];

export const ideaFields = (options: Options): FieldSpec[] => [
  { name: 'title', label: 'Judul', kind: 'text', required: true, max: 150 },
  ...links(options),
  url,
  notes,
];

const linkBody = (values: FormValues) => ({
  campaignId: values.optional('campaignId'),
  packageId: values.optional('packageId'),
  materialUrl: values.optional('materialUrl'),
  notes: values.optional('notes'),
});

export const activityBody = (values: FormValues) => ({
  name: values.text('name'),
  platformId: values.optional('platformId'),
  plannedDate: values.optional('plannedDate'),
  status: values.text('status') as EditableStatus,
  ...linkBody(values),
});

export const contentBody = (values: FormValues) => ({
  title: values.text('title'),
  platformId: values.optional('platformId'),
  plannedDate: values.text('plannedDate'),
  status: values.text('status') as EditableStatus,
  ...linkBody(values),
});

export const ideaBody = (values: FormValues) => ({
  title: values.text('title'),
  ...linkBody(values),
});
