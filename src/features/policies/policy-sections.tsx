'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';

import {
  archiveDpPolicy,
  archiveSettlementPolicy,
  createDpPolicy,
  createSettlementPolicy,
  dpPoliciesQuery,
  policyKeys,
  settlementPoliciesQuery,
} from './api';

function Archive({
  archivedAt,
  name,
  canEdit,
  archive,
}: {
  archivedAt: string | null;
  name: string;
  canEdit: boolean;
  archive: () => Promise<unknown>;
}) {
  if (archivedAt) return <StatusBadge tone="neutral" label="Diarsipkan" />;
  if (!canEdit) return <StatusBadge tone="success" label="Aktif" />;
  return (
    <FormDialog
      trigger={<ActionButton aria-label={`Arsipkan ${name}`}>Arsipkan</ActionButton>}
      title={`Arsipkan "${name}"?`}
      description="Kebijakan tidak bisa dipilih lagi untuk versi paket baru."
      submitLabel="Arsipkan"
      destructive
      invalidate={[policyKeys.all]}
      onSubmit={archive}
    />
  );
}

function DpPolicies({ canEdit }: { canEdit: boolean }) {
  const list = useQuery(dpPoliciesQuery);
  return (
    <Section
      title="Kebijakan DP"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah kebijakan DP</ActionButton>}
            title="Tambah kebijakan DP"
            fields={[
              { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
              {
                name: 'ruleType',
                label: 'Jenis',
                kind: 'select',
                required: true,
                options: [
                  { value: 'persen', label: 'Persen dari total' },
                  { value: 'nominal', label: 'Nominal rupiah' },
                ],
              },
              {
                name: 'ruleValue',
                label: 'Nilai',
                kind: 'integer',
                required: true,
                min: 1,
                description: 'Persen (maks. 100) atau rupiah utuh.',
              },
            ]}
            submitLabel="Simpan"
            invalidate={[policyKeys.all]}
            onSubmit={(values) =>
              createDpPolicy({
                name: values.text('name'),
                ruleType: values.text('ruleType') as 'persen' | 'nominal',
                ruleValue: values.number('ruleValue'),
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(items) => (
          <ListTable
            label="Kebijakan DP"
            rows={items}
            rowKey={(row) => row.id}
            columns={[
              { header: 'Nama', cell: (row) => row.name },
              {
                header: 'Aturan',
                cell: (row) =>
                  row.ruleType === 'persen'
                    ? `${String(row.ruleValue)}%`
                    : formatRupiah(row.ruleValue),
              },
              {
                header: 'Status',
                cell: (row) => (
                  <Archive
                    archivedAt={row.archivedAt}
                    name={row.name}
                    canEdit={canEdit}
                    archive={() => archiveDpPolicy(row.id)}
                  />
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

function SettlementPolicies({ canEdit }: { canEdit: boolean }) {
  const list = useQuery(settlementPoliciesQuery);
  return (
    <Section
      title="Kebijakan pelunasan"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah kebijakan pelunasan</ActionButton>}
            title="Tambah kebijakan pelunasan"
            fields={[
              { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
              {
                name: 'daysBeforeEvent',
                label: 'Tenggat (hari sebelum acara)',
                kind: 'integer',
                required: true,
                min: 0,
                max: 365,
              },
              { name: 'notes', label: 'Catatan', kind: 'textarea', max: 500 },
            ]}
            submitLabel="Simpan"
            invalidate={[policyKeys.all]}
            onSubmit={(values) =>
              createSettlementPolicy({
                name: values.text('name'),
                daysBeforeEvent: values.number('daysBeforeEvent'),
                notes: values.optional('notes'),
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(items) => (
          <ListTable
            label="Kebijakan pelunasan"
            rows={items}
            rowKey={(row) => row.id}
            columns={[
              { header: 'Nama', cell: (row) => row.name },
              { header: 'Tenggat', cell: (row) => `H-${String(row.daysBeforeEvent)}` },
              {
                header: 'Status',
                cell: (row) => (
                  <Archive
                    archivedAt={row.archivedAt}
                    name={row.name}
                    canEdit={canEdit}
                    archive={() => archiveSettlementPolicy(row.id)}
                  />
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

export function PolicySections() {
  const canView = useCan('settings', 'V');
  const canEdit = useCan('settings', 'E');
  if (!canView) return null;
  return (
    <>
      <DpPolicies canEdit={canEdit} />
      <SettlementPolicies canEdit={canEdit} />
    </>
  );
}
