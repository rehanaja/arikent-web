'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';

import { categoriesQuery, categoryKeys, createCategory, updateCategory } from './api';

function Categories() {
  const canEdit = useCan('settings', 'E');
  const list = useQuery(categoriesQuery);
  return (
    <Section
      title="Kategori transaksi"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah kategori</ActionButton>}
            title="Tambah kategori"
            fields={[
              { name: 'name', label: 'Nama', kind: 'text', required: true, max: 80 },
              {
                name: 'direction',
                label: 'Arah',
                kind: 'select',
                required: true,
                options: [
                  { value: 'masuk', label: 'Masuk' },
                  { value: 'keluar', label: 'Keluar' },
                ],
              },
            ]}
            submitLabel="Simpan"
            invalidate={[categoryKeys.all]}
            onSubmit={(values) =>
              createCategory({
                name: values.text('name'),
                direction: values.text('direction') as 'masuk' | 'keluar',
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(items) => (
          <ListTable
            label="Kategori transaksi"
            rows={items}
            rowKey={(row) => row.id}
            columns={[
              { header: 'Nama', cell: (row) => row.name },
              { header: 'Arah', cell: (row) => row.direction },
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
                      title="Ubah kategori"
                      fields={[
                        { name: 'name', label: 'Nama', kind: 'text', required: true, max: 80 },
                        { name: 'isActive', label: 'Aktif', kind: 'checkbox' },
                      ]}
                      initial={{ name: row.name, isActive: row.isActive }}
                      submitLabel="Simpan"
                      invalidate={[categoryKeys.all]}
                      onSubmit={(values) =>
                        updateCategory(row.id, {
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

export function CategorySection() {
  const canView = useCan('income_expenses', 'V');
  const canManage = useCan('settings', 'V');
  return canView && canManage ? <Categories /> : null;
}
