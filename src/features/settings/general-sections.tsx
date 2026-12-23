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
import { formatRupiah } from '@/lib/format';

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
            <p className="text-xs text-muted-foreground">
              Pembersihan berkas unggahan yang belum terkonfirmasi berjalan otomatis tiap jam.
              Penghapusan otomatis data bisnis mengikuti fase berikutnya.
            </p>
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
                  description="Menyimpan target masa retensi bisnis. Pembersihan berkas unggahan tak terkonfirmasi sudah berjalan otomatis tiap jam."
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

function DiscountPolicySection({ canEdit }: { canEdit: boolean }) {
  const settings = useQuery(settingsQuery);
  return (
    <Section
      title="Kebijakan diskon Quotation"
      description="Menentukan batas diskon mandiri Admin pada penawaran klien. Tidak ada angka bawaan: bila belum diatur atau terlampaui, diskon manual wajib disetujui Owner."
    >
      <QueryState query={settings}>
        {({ discountPolicy }) => (
          <>
            <Details
              items={[
                [
                  'Batas diskon persen Admin',
                  discountPolicy?.adminMaxDiscountPercent !== null &&
                  discountPolicy?.adminMaxDiscountPercent !== undefined
                    ? `${String(discountPolicy.adminMaxDiscountPercent)}%`
                    : 'Belum diatur (wajib persetujuan Owner)',
                ],
                [
                  'Batas diskon nominal Admin',
                  discountPolicy?.adminMaxDiscountNominal !== null &&
                  discountPolicy?.adminMaxDiscountNominal !== undefined
                    ? formatRupiah(discountPolicy.adminMaxDiscountNominal)
                    : 'Belum diatur (wajib persetujuan Owner)',
                ],
                [
                  'Gabung promosi & diskon manual',
                  discountPolicy?.allowStackingPromoAndManual
                    ? 'Diizinkan tanpa persetujuan tambahan'
                    : 'Memerlukan persetujuan Owner',
                ],
                [
                  'Subtotal minimal diskon mandiri',
                  discountPolicy?.minSubtotalForDiscount !== null &&
                  discountPolicy?.minSubtotalForDiscount !== undefined
                    ? formatRupiah(discountPolicy.minSubtotalForDiscount)
                    : 'Tidak dibatasi',
                ],
              ]}
            />
            {canEdit ? (
              <div className="flex flex-wrap gap-2">
                <FormDialog
                  trigger={<ActionButton>Atur kebijakan diskon</ActionButton>}
                  title="Kebijakan diskon Quotation"
                  description="Kosongkan batas persen atau nominal jika ingin setiap diskon manual Admin selalu melewati persetujuan Owner."
                  fields={[
                    {
                      name: 'adminMaxDiscountPercent',
                      label: 'Batas diskon persen mandiri Admin (%)',
                      kind: 'decimal',
                      max: 100,
                    },
                    {
                      name: 'adminMaxDiscountNominal',
                      label: 'Batas diskon nominal mandiri Admin (rupiah)',
                      kind: 'money',
                    },
                    {
                      name: 'minSubtotalForDiscount',
                      label: 'Subtotal minimal untuk diskon mandiri (rupiah)',
                      kind: 'money',
                    },
                    {
                      name: 'allowStackingPromoAndManual',
                      label: 'Izinkan Admin menggabungkan promosi aktif dengan diskon manual',
                      kind: 'checkbox',
                    },
                  ]}
                  initial={{
                    adminMaxDiscountPercent: discountPolicy?.adminMaxDiscountPercent ?? '',
                    adminMaxDiscountNominal: discountPolicy?.adminMaxDiscountNominal ?? '',
                    minSubtotalForDiscount: discountPolicy?.minSubtotalForDiscount ?? '',
                    allowStackingPromoAndManual:
                      discountPolicy?.allowStackingPromoAndManual ?? false,
                  }}
                  submitLabel="Simpan kebijakan"
                  invalidate={[settingsQuery.queryKey, ['quotations', 'discount-policy']]}
                  onSubmit={(values) =>
                    unwrap(
                      api.PUT('/api/v1/settings/discount-policy', {
                        body: {
                          adminMaxDiscountPercent: values.text('adminMaxDiscountPercent')
                            ? values.decimal('adminMaxDiscountPercent')
                            : null,
                          adminMaxDiscountNominal: values.optionalNumber('adminMaxDiscountNominal'),
                          minSubtotalForDiscount: values.optionalNumber('minSubtotalForDiscount'),
                          allowStackingPromoAndManual: values.flag('allowStackingPromoAndManual'),
                        },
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

export function GeneralSections() {
  const canView = useCan('settings', 'V');
  const canEdit = useCan('settings', 'E');
  if (!canView) return null;
  return (
    <>
      <General canEdit={canEdit} />
      <DiscountPolicySection canEdit={canEdit} />
      <PaymentMethods canEdit={canEdit} />
    </>
  );
}
