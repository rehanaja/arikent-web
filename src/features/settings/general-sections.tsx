'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { api, unwrap } from '@/lib/api';
import { useCan } from '@/lib/auth';

const settingsQuery = queryOptions({
  queryKey: ['settings', 'general'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settings', { signal })),
});
const methodsQuery = queryOptions({
  queryKey: ['payment-methods', 'settings'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settings/payment-methods', { signal })),
});

function General({ canEdit }: { canEdit: boolean }) {
  const settings = useQuery(settingsQuery);
  return (
    <Section title="Umum">
      <QueryState query={settings}>
        {({ timezone, retentionMonths }) => (
          <>
            <Details
              items={[
                ['Zona waktu', timezone],
                [
                  'Retensi data',
                  retentionMonths === null ? 'Belum diatur' : `${String(retentionMonths)} bulan`,
                ],
              ]}
            />
            {canEdit ? (
              <div className="flex flex-wrap gap-2">
                <FormDialog
                  trigger={<ActionButton>Ubah zona waktu</ActionButton>}
                  title="Zona waktu"
                  fields={[
                    {
                      name: 'timezone',
                      label: 'Zona waktu',
                      kind: 'select',
                      required: true,
                      options: ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'].map((value) => ({
                        value,
                        label: value,
                      })),
                    },
                  ]}
                  initial={{ timezone: timezone ?? '' }}
                  submitLabel="Simpan"
                  invalidate={[settingsQuery.queryKey]}
                  onSubmit={(values) =>
                    unwrap(
                      api.PUT('/api/v1/settings/timezone', {
                        body: { timezone: values.text('timezone') },
                      }),
                    )
                  }
                />
                <FormDialog
                  trigger={<ActionButton>Ubah retensi</ActionButton>}
                  title="Retensi data"
                  fields={[
                    { name: 'months', label: 'Bulan', kind: 'integer', required: true, min: 1 },
                  ]}
                  initial={{ months: retentionMonths ?? '' }}
                  submitLabel="Simpan"
                  invalidate={[settingsQuery.queryKey]}
                  onSubmit={(values) =>
                    unwrap(
                      api.PUT('/api/v1/settings/retention', {
                        body: { months: values.number('months') },
                      }),
                    )
                  }
                />
              </div>
            ) : null}
          </>
        )}
      </QueryState>
    </Section>
  );
}

function PaymentMethods({ canEdit }: { canEdit: boolean }) {
  const methods = useQuery(methodsQuery);
  const invalidate = [['payment-methods']];
  return (
    <Section
      title="Metode pembayaran"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah metode</ActionButton>}
            title="Tambah metode pembayaran"
            fields={[{ name: 'name', label: 'Nama', kind: 'text', required: true, max: 60 }]}
            submitLabel="Simpan"
            invalidate={invalidate}
            onSubmit={(values) =>
              unwrap(
                api.POST('/api/v1/settings/payment-methods', {
                  body: { name: values.text('name') },
                }),
              )
            }
          />
        ) : null
      }
    >
      <QueryState query={methods}>
        {(items) => (
          <ListTable
            label="Metode pembayaran"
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
                      title="Ubah metode pembayaran"
                      fields={[
                        { name: 'name', label: 'Nama', kind: 'text', required: true, max: 60 },
                        { name: 'isActive', label: 'Aktif', kind: 'checkbox' },
                      ]}
                      initial={{ name: row.name, isActive: row.isActive }}
                      submitLabel="Simpan"
                      invalidate={invalidate}
                      onSubmit={(values) =>
                        unwrap(
                          api.PATCH('/api/v1/settings/payment-methods/{id}', {
                            params: { path: { id: row.id } },
                            body: { name: values.text('name'), isActive: values.flag('isActive') },
                          }),
                        )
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

export function GeneralSections() {
  const canView = useCan('settings', 'V');
  const canEdit = useCan('settings', 'E');
  if (!canView) return null;
  return (
    <>
      <General canEdit={canEdit} />
      <PaymentMethods canEdit={canEdit} />
    </>
  );
}
