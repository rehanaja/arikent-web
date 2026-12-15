'use client';

import { useQuery } from '@tanstack/react-query';

import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { dpPoliciesQuery, settlementPoliciesQuery } from '@/features/policies';
import { useCan } from '@/lib/auth';

import { parseComposition } from './composition';

const active = (items: { id: string; name: string; archivedAt: string | null }[] | undefined) =>
  (items ?? [])
    .filter((item) => !item.archivedAt)
    .map((item) => ({ value: item.id, label: item.name }));

/** Field satu versi paket. Kosong bila pemakai tidak boleh melihat kebijakan. */
export function useVersionFields(): FieldSpec[] | null {
  const allowed = useCan('settings', 'V');
  const dp = useQuery({ ...dpPoliciesQuery, enabled: allowed });
  const settlement = useQuery({ ...settlementPoliciesQuery, enabled: allowed });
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
      options: active(dp.data),
    },
    {
      name: 'settlementPolicyId',
      label: 'Kebijakan pelunasan',
      kind: 'select',
      required: true,
      options: active(settlement.data),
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
