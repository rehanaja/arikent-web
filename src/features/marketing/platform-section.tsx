'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';

import { createPlatform, marketingKeys, platformsQuery, updatePlatform } from './api';

function Platforms() {
  const canEdit = useCan('settings', 'E');
  const list = useQuery(platformsQuery);
  return (
    <Section
      title="Platform konten"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah platform</ActionButton>}
            title="Tambah platform"
            fields={[{ name: 'name', label: 'Nama', kind: 'text', required: true, max: 60 }]}
            submitLabel="Simpan"
            invalidate={[marketingKeys.all]}
            onSubmit={(values) => createPlatform({ name: values.text('name') })}
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(items) => (
          <ListTable
            label="Platform konten"
            rows={items}
            rowKey={(row) => row.id}
            columns={[
              { header: 'Nama', cell: (row) => row.name },
              {
                header: 'Status',
                cell: (row) => (
                  <StatusBadge
                    tone={row.isActive ? 'success' : 'neutral'}
                    label={row.isActive ? 'Aktif' : 'Nonaktif'}
                  />
                ),
              },
              {
                header: 'Aksi',
                cell: (row) =>
                  canEdit ? (
                    <FormDialog
                      trigger={<ActionButton aria-label={`Ubah ${row.name}`}>Ubah</ActionButton>}
                      title="Ubah platform"
                      fields={[
                        { name: 'name', label: 'Nama', kind: 'text', required: true, max: 60 },
                        { name: 'isActive', label: 'Aktif', kind: 'checkbox' },
                      ]}
                      initial={{ name: row.name, isActive: row.isActive }}
                      submitLabel="Simpan"
                      invalidate={[marketingKeys.all]}
                      onSubmit={(values) =>
                        updatePlatform(row.id, {
                          name: values.text('name'),
                          isActive: values.flag('isActive'),
                        })
                      }
                    />
                  ) : null,
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

export function PlatformSection() {
  const canView = useCan('marketing', 'V');
  const canManage = useCan('settings', 'V');
  return canView && canManage ? <Platforms /> : null;
}
