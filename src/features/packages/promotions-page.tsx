'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense, useMemo } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import type { FieldSpec } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { Button } from '@/components/ui/button';
import { useCan, useCapability } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  activatePromotion,
  approvalKeys,
  archivePromotion,
  createPromotion,
  packageListQuery,
  pausePromotion,
  type Promotion,
  promotionKeys,
  promotionListQuery,
  type PromotionStatus,
  submitApproval,
  updatePromotion,
} from './api';
import { PackagesNav } from './packages-nav';
import { PROMOTION_STATUS_OPTIONS, PromotionStatusBadge } from './status';

const column = createDataColumns<Promotion>();
const STATUS_KEYS = new Set<string>(PROMOTION_STATUS_OPTIONS.map((item) => item.value));

const DISCOUNT_TYPE_OPTIONS = [
  { value: 'percentage', label: 'Persentase (%)' },
  { value: 'nominal', label: 'Nominal Rupiah (Rp)' },
];

const invalidate = [promotionKeys.all, approvalKeys.all];

function formatPromoDiscount(promo: Promotion): string {
  if (promo.discountValue === null) return '—';
  if (promo.discountType === 'percentage') {
    const cap = promo.maxDiscountCap ? ` (maks ${formatRupiah(promo.maxDiscountCap)})` : '';
    return `${String(promo.discountValue)}%${cap}`;
  }
  return formatRupiah(promo.discountValue);
}

function PromotionRowActions({
  promo,
  packageOptions,
}: {
  promo: Promotion;
  packageOptions: { value: string; label: string }[];
}) {
  const canEdit = useCan('packages', 'E');
  const canArchive = useCan('packages', 'D');
  const canManagePricing = useCapability('packages:manage_pricing');
  const hasEditInfo = useCapability('packages:edit_info');
  const hasManageDraft = useCapability('packages:draft_manage');
  const canSubmitApproval = useCapability('packages:submit_approval');

  const canEditInfo = canManagePricing || hasEditInfo;
  const canManageDraft = canManagePricing || hasManageDraft;

  if (promo.status === 'Archived' || promo.archivedAt) {
    return null;
  }

  const canEditCommercial = canManagePricing || (canManageDraft && promo.status === 'Draft');

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {canEdit && canEditInfo && promo.status !== 'Pending Approval' ? (
        <FormDialog
          trigger={<ActionButton>Ubah</ActionButton>}
          title={`Ubah promosi · ${promo.code}`}
          description={
            canEditCommercial
              ? 'Ubah informasi, aturan diskon, dan periode promosi.'
              : 'Anda dapat memperbarui nama, deskripsi, dan syarat promosi aktif.'
          }
          fields={[
            { name: 'name', label: 'Nama promosi', kind: 'text', required: true, max: 200 },
            { name: 'description', label: 'Deskripsi', kind: 'textarea', max: 2000 },
            { name: 'terms', label: 'Syarat & ketentuan', kind: 'textarea', max: 2000 },
            ...(canEditCommercial
              ? ([
                  {
                    name: 'discountType',
                    label: 'Tipe diskon',
                    kind: 'select',
                    required: true,
                    options: DISCOUNT_TYPE_OPTIONS,
                  },
                  {
                    name: 'discountValue',
                    label: 'Nilai diskon (% atau Rp)',
                    kind: 'decimal',
                    required: true,
                  },
                  {
                    name: 'maxDiscountCap',
                    label: 'Batas maksimum potongan rupiah (opsional)',
                    kind: 'money',
                  },
                  { name: 'startDate', label: 'Tanggal mulai', kind: 'date', required: true },
                  { name: 'endDate', label: 'Tanggal berakhir', kind: 'date', required: true },
                  {
                    name: 'appliesToAllPackages',
                    label: 'Berlaku untuk semua paket Published',
                    kind: 'checkbox',
                  },
                  {
                    name: 'packageIds',
                    label: 'Paket spesifik (bila tidak semua paket)',
                    kind: 'multiselect',
                    options: packageOptions,
                  },
                ] satisfies FieldSpec[])
              : []),
          ]}
          initial={{
            name: promo.name,
            description: promo.description ?? '',
            terms: promo.terms ?? '',
            discountType: promo.discountType,
            discountValue: promo.discountValue ?? '',
            maxDiscountCap: promo.maxDiscountCap ?? '',
            startDate: promo.startDate,
            endDate: promo.endDate,
            appliesToAllPackages: promo.appliesToAllPackages,
            packageIds: promo.packages.map((p) => p.id),
          }}
          submitLabel="Simpan"
          invalidate={invalidate}
          onSubmit={(values) => {
            const appliesAll = values.flag('appliesToAllPackages');
            return updatePromotion(promo.id, {
              name: values.text('name'),
              description: values.optional('description'),
              terms: values.optional('terms'),
              ...(canEditCommercial
                ? {
                    discountType: values.text('discountType') as 'percentage' | 'nominal',
                    discountValue: values.decimal('discountValue'),
                    maxDiscountCap: values.optionalNumber('maxDiscountCap'),
                    startDate: values.text('startDate'),
                    endDate: values.text('endDate'),
                    appliesToAllPackages: appliesAll,
                    packageIds: appliesAll ? [] : values.list('packageIds'),
                  }
                : {}),
            });
          }}
        />
      ) : null}

      {canEdit && canSubmitApproval && !canManagePricing && promo.status === 'Draft' ? (
        <FormDialog
          trigger={<ActionButton variant="default">Ajukan approval</ActionButton>}
          title={`Ajukan persetujuan promosi · ${promo.code}`}
          description="Promosi akan masuk antrean persetujuan Owner sebelum dapat dipakai pada Quotation."
          fields={[
            {
              name: 'requestNotes',
              label: 'Catatan untuk Owner (opsional)',
              kind: 'textarea',
              max: 1000,
            },
          ]}
          submitLabel="Ajukan ke Owner"
          successMessage="Promosi diajukan ke Owner"
          invalidate={invalidate}
          onSubmit={(values) =>
            submitApproval({
              targetType: 'promotion',
              targetId: promo.id,
              ...(values.maybe('requestNotes')
                ? { requestNotes: values.maybe('requestNotes') }
                : {}),
            })
          }
        />
      ) : null}

      {canManagePricing && (promo.status === 'Draft' || promo.status === 'Paused') ? (
        <FormDialog
          trigger={<ActionButton variant="default">Aktifkan</ActionButton>}
          title={`Aktifkan promosi · ${promo.code}`}
          description="Promosi akan berstatus Active (atau Scheduled jika tanggal mulai di masa depan) dan tersedia di Quotation Builder."
          fields={[]}
          submitLabel="Aktifkan sekarang"
          successMessage="Promosi diaktifkan"
          invalidate={invalidate}
          onSubmit={() => activatePromotion(promo.id)}
        />
      ) : null}

      {canManagePricing && (promo.status === 'Active' || promo.status === 'Scheduled') ? (
        <FormDialog
          trigger={<ActionButton>Jeda</ActionButton>}
          title={`Jeda promosi · ${promo.code}`}
          description="Promosi yang dijeda tidak bisa dipilih pada Quotation baru, tetapi Quotation yang sudah ada tetap aman."
          fields={[{ name: 'reason', label: 'Alasan jeda (opsional)', kind: 'textarea', max: 500 }]}
          submitLabel="Jeda promosi"
          successMessage="Promosi dijeda"
          invalidate={invalidate}
          onSubmit={(values) => pausePromotion(promo.id, values.maybe('reason'))}
        />
      ) : null}

      {canArchive ? (
        <FormDialog
          trigger={<ActionButton>Arsipkan</ActionButton>}
          title={`Arsipkan promosi · ${promo.code}`}
          description="Promosi yang diarsipkan tidak dapat diaktifkan kembali. Snapshot quotation lama tetap tersimpan."
          fields={[]}
          submitLabel="Arsipkan"
          destructive
          successMessage="Promosi diarsipkan"
          invalidate={invalidate}
          onSubmit={() => archivePromotion(promo.id)}
        />
      ) : null}
    </div>
  );
}

function PromotionsContent() {
  const { get } = useFilterParams();
  const canCreate = useCan('packages', 'C');
  const canManagePricing = useCapability('packages:manage_pricing');
  const hasManageDraft = useCapability('packages:draft_manage');
  const canCreatePromo = canCreate && (canManagePricing || hasManageDraft);
  const canViewNonPublic = useCapability('packages:view_non_public');
  const canViewPrice = useCapability('packages:view_price');

  const search = get('search').trim();
  const rawStatus = get('status');
  const status =
    canViewNonPublic && STATUS_KEYS.has(rawStatus) ? (rawStatus as PromotionStatus) : undefined;

  const publishedPackages = useQuery({
    ...packageListQuery({ page: 1, limit: 100, status: 'Published' }),
    enabled: canCreatePromo || canManagePricing,
  });

  const packageOptions = useMemo(
    () =>
      (publishedPackages.data?.items ?? []).map((pkg) => ({
        value: pkg.id,
        label: `${pkg.code} · ${pkg.name}`,
      })),
    [publishedPackages.data],
  );

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('code', {
          header: 'Kode',
          cell: ({ getValue }) => <span className="font-mono text-xs">{getValue()}</span>,
        }),
        column.accessor('name', {
          header: 'Promosi',
          cell: ({ row }) => (
            <div className="min-w-0">
              <p className="font-medium text-foreground">{row.original.name}</p>
              {row.original.description ? (
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {row.original.description}
                </p>
              ) : null}
            </div>
          ),
        }),
        ...(canViewPrice
          ? [
              column.display({
                id: 'discount',
                header: 'Potongan',
                cell: ({ row }) => (
                  <span className="font-medium tabular-nums">
                    {formatPromoDiscount(row.original)}
                  </span>
                ),
              }),
            ]
          : []),
        column.display({
          id: 'period',
          header: 'Periode',
          cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
              {row.original.startDate} s.d. {row.original.endDate}
            </span>
          ),
        }),
        column.display({
          id: 'scope',
          header: 'Cakupan',
          cell: ({ row }) =>
            row.original.appliesToAllPackages ? (
              <span className="text-xs text-muted-foreground">Semua paket</span>
            ) : (
              <span className="text-xs text-muted-foreground">
                {row.original.packages.map((p) => p.code).join(', ') || '—'}
              </span>
            ),
        }),
        column.display({
          id: 'status',
          header: 'Status',
          cell: ({ row }) => <PromotionStatusBadge status={row.original.effectiveStatus} />,
        }),
        column.display({
          id: 'actions',
          header: 'Aksi',
          meta: { align: 'right' },
          cell: ({ row }) => (
            <PromotionRowActions promo={row.original} packageOptions={packageOptions} />
          ),
        }),
      ]),
    [canViewPrice, packageOptions],
  );

  return (
    <RequirePermission module="packages">
      <PageHeader
        title="Promosi komersial"
        description="Program potongan harga terikat periode untuk digunakan pada Quotation tanpa mengubah harga dasar katalog."
        actions={
          canCreatePromo ? (
            <FormDialog
              trigger={<Button>Buat promosi</Button>}
              title="Buat promosi baru"
              description={
                canManagePricing
                  ? 'Owner dapat menyimpan sebagai Draft atau langsung mengaktifkan / menjadwalkan promosi.'
                  : 'Promosi dibuat sebagai Draft dan perlu diajukan ke Owner agar dapat dipakai pada Quotation.'
              }
              fields={[
                { name: 'code', label: 'Kode promosi', kind: 'text', required: true, max: 40 },
                { name: 'name', label: 'Nama promosi', kind: 'text', required: true, max: 200 },
                {
                  name: 'discountType',
                  label: 'Tipe potongan',
                  kind: 'select',
                  required: true,
                  options: DISCOUNT_TYPE_OPTIONS,
                },
                {
                  name: 'discountValue',
                  label: 'Nilai potongan (% atau Rp)',
                  kind: 'decimal',
                  required: true,
                },
                {
                  name: 'maxDiscountCap',
                  label: 'Batas maksimum potongan rupiah (opsional)',
                  kind: 'money',
                },
                { name: 'startDate', label: 'Tanggal mulai', kind: 'date', required: true },
                { name: 'endDate', label: 'Tanggal berakhir', kind: 'date', required: true },
                {
                  name: 'appliesToAllPackages',
                  label: 'Berlaku untuk semua paket Published',
                  kind: 'checkbox',
                },
                {
                  name: 'packageIds',
                  label: 'Paket spesifik (bila tidak semua paket)',
                  kind: 'multiselect',
                  options: packageOptions,
                },
                { name: 'description', label: 'Deskripsi (opsional)', kind: 'textarea', max: 2000 },
                {
                  name: 'terms',
                  label: 'Syarat & ketentuan (opsional)',
                  kind: 'textarea',
                  max: 2000,
                },
                ...(canManagePricing
                  ? ([
                      {
                        name: 'activateNow',
                        label: 'Aktifkan / jadwalkan langsung sekarang',
                        kind: 'checkbox',
                      },
                    ] satisfies FieldSpec[])
                  : []),
              ]}
              initial={{
                discountType: 'percentage',
                appliesToAllPackages: true,
                activateNow: canManagePricing,
              }}
              submitLabel="Simpan promosi"
              successMessage="Promosi dibuat"
              invalidate={invalidate}
              onSubmit={(values) => {
                const appliesAll = values.flag('appliesToAllPackages');
                return createPromotion({
                  code: values.text('code'),
                  name: values.text('name'),
                  discountType: values.text('discountType') as 'percentage' | 'nominal',
                  discountValue: values.decimal('discountValue'),
                  maxDiscountCap: values.optionalNumber('maxDiscountCap'),
                  startDate: values.text('startDate'),
                  endDate: values.text('endDate'),
                  appliesToAllPackages: appliesAll,
                  packageIds: appliesAll ? [] : values.list('packageIds'),
                  description: values.optional('description'),
                  terms: values.optional('terms'),
                  activateNow: canManagePricing && values.flag('activateNow'),
                });
              }}
            />
          ) : null
        }
      />
      <PackagesNav active="promotions" />
      <FilterBar>
        <SearchFilter label="Cari kode atau nama promosi" />
        {canViewNonPublic ? (
          <SelectFilter
            label="Status"
            name="status"
            allLabel="Semua status aktif"
            options={[...PROMOTION_STATUS_OPTIONS]}
          />
        ) : null}
      </FilterBar>
      <DataTable
        label="Daftar promosi"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          promotionListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(status ? { status } : {}),
            ...(status === 'Archived' ? { archived: true } : {}),
          })
        }
      />
    </RequirePermission>
  );
}

export function PromotionsPage() {
  return (
    <Suspense>
      <PromotionsContent />
    </Suspense>
  );
}
