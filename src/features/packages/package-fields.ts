'use client';

import { useQuery } from '@tanstack/react-query';

import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { useCan } from '@/lib/auth';

import { packagePoliciesQuery } from './api';
import { parseComposition } from './composition';

const toOptions = (items: { id: string; name: string; archivedAt: string | null }[] | undefined) =>
  (items ?? [])
    .filter((item) => !item.archivedAt)
    .map((item) => ({ value: item.id, label: item.name }));

/** Field satu versi paket (terbuka untuk Owner & Admin Marketing yang berhak menyusun draft/usulan). */
export function useVersionFields(): FieldSpec[] | null {
  const canCreate = useCan('packages', 'C');
  const canEdit = useCan('packages', 'E');
  const allowed = canCreate || canEdit;
  const policies = useQuery({ ...packagePoliciesQuery, enabled: allowed });
  if (!allowed) return null;
  return [
    { name: 'publicPrice', label: 'Harga jual (rupiah)', kind: 'money', required: true },
    {
      name: 'composition',
      label: 'Isi paket',
      kind: 'textarea',
      required: true,
      description: 'Satu baris per isi, mis. "MC: 1 orang". Jangan isi honor atau biaya.',
    },
    {
      name: 'dpPolicyId',
      label: 'Kebijakan DP',
      kind: 'select',
      required: true,
      options: toOptions(policies.data?.dpPolicies),
    },
    {
      name: 'settlementPolicyId',
      label: 'Kebijakan pelunasan',
      kind: 'select',
      required: true,
      options: toOptions(policies.data?.settlementPolicies),
    },
  ];
}

export const versionBody = (values: FormValues, previous?: object) => ({
  publicPrice: values.number('publicPrice'),
  // API menerima objek bebas; tipe generasinya hanya menyebut teks.
  composition: parseComposition(values.text('composition'), previous) as Record<string, string>,
  dpPolicyId: values.text('dpPolicyId'),
  settlementPolicyId: values.text('settlementPolicyId'),
});

export const formatHighlights = (items: readonly string[] | undefined): string =>
  (items ?? []).join('\n');

export const parseHighlights = (raw: string): string[] =>
  raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
