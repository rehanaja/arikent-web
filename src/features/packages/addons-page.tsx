'use client';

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
  addonKeys,
  addonListQuery,
  approvalKeys,
  archiveAddon,
  createAddon,
  deactivateAddon,
  type PackageAddon,
  type PackageStatus,
  publishAddon,
  submitApproval,
  updateAddon,
} from './api';
import { PackagesNav } from './packages-nav';
import {
  ADDON_PRICING_UNIT_LABELS,
  ADDON_SCOPE_LABELS,
  PACKAGE_STATUS_OPTIONS,
  PackageStatusBadge,
} from './status';

const column = createDataColumns<PackageAddon>();
const STATUS_KEYS = new Set<string>(PACKAGE_STATUS_OPTIONS.map((item) => item.value));

const CATEGORY_OPTIONS = [
  { value: 'Talent', label: 'Talent' },
  { value: 'Durasi', label: 'Durasi' },
  { value: 'Sound System', label: 'Sound System' },
  { value: 'Crew & Operator', label: 'Crew & Operator' },
  { value: 'Lainnya', label: 'Lainnya' },
] as const;

const UNIT_OPTIONS = [
  { value: 'flat', label: 'Flat / Acara' },
  { value: 'per_hour', label: 'Per Jam' },
  { value: 'per_person', label: 'Per Orang' },
  { value: 'per_unit', label: 'Per Unit' },
] as const;

const SCOPE_OPTIONS = [
  { value: 'global', label: 'Semua Paket' },
  { value: 'package_specific', label: 'Paket Tertentu' },
] as const;

const invalidate = [addonKeys.all, approvalKeys.all];

function AddonRowActions({ addon }: { addon: PackageAddon }) {
  const canEdit = useCan('packages', 'E');
  const canArchive = useCan('packages', 'D');
  const canManagePricing = useCapability('packages:manage_pricing');
  const hasEditInfo = useCapability('packages:edit_info');
  const hasManageDraft = useCapability('packages:draft_manage');
  const canEditInfo = canManagePricing || hasEditInfo;
  const canManageDraft = canManagePricing || hasManageDraft;
  const canSubmitApproval = useCapability('packages:submit_approval');

  if (addon.status === 'Archived' || addon.archivedAt) {
    return null;
  }

  const canDirectEditCommercial = canManagePricing || (canManageDraft && addon.status === 'Draft');

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {canEdit && canEditInfo ? (
        <FormDialog
          trigger={<ActionButton>Ubah</ActionButton>}
          title={`Ubah add-on · ${addon.code}`}
          description={
            canDirectEditCommercial
              ? 'Perubahan akan langsung disimpan.'
              : 'Anda dapat memperbarui informasi deskriptif langsung. Untuk mengubah harga add-on aktif, gunakan Ajukan harga.'
          }
          fields={[
            { name: 'name', label: 'Nama add-on', kind: 'text', required: true, max: 150 },
            {
              name: 'category',
              label: 'Kategori',
              kind: 'select',
              required: true,
              options: [...CATEGORY_OPTIONS],
            },
            { name: 'description', label: 'Deskripsi', kind: 'textarea', max: 1500 },
            ...(canDirectEditCommercial
              ? ([
                  {
                    name: 'pricingUnit',
                    label: 'Satuan harga',
                    kind: 'select',
                    required: true,
                    options: [...UNIT_OPTIONS],
                  },
                  {
                    name: 'unitPrice',
                    label: 'Harga satuan (rupiah)',
                    kind: 'money',
                    required: true,
                  },
                  {
                    name: 'scope',
                    label: 'Cakupan paket',
                    kind: 'select',
                    required: true,
                    options: [...SCOPE_OPTIONS],
                  },
                ] satisfies FieldSpec[])
              : []),
          ]}
          initial={{
            name: addon.name,
            category: addon.category,
            description: addon.description ?? '',
            pricingUnit: addon.pricingUnit,
            unitPrice: addon.unitPrice ?? '',
            scope: addon.scope,
          }}
          submitLabel="Simpan"
          invalidate={invalidate}
          onSubmit={(values) =>
            updateAddon(addon.id, {
              name: values.text('name'),
              category: values.text('category'),
              description: values.optional('description') ?? null,
              ...(canDirectEditCommercial
                ? {
                    pricingUnit: values.text('pricingUnit') as
                      'flat' | 'per_hour' | 'per_person' | 'per_unit',
                    unitPrice: values.number('unitPrice'),
                    scope: values.text('scope') as 'global' | 'package_specific',
                  }
                : {}),
            })
          }
        />
      ) : null}

      {canEdit && canSubmitApproval && !canManagePricing && addon.status === 'Draft' ? (
        <FormDialog
          trigger={<ActionButton variant="default">Ajukan publikasi</ActionButton>}
          title={`Ajukan publikasi add-on · ${addon.code}`}
          fields={[
            {
              name: 'requestNotes',
              label: 'Catatan untuk Owner (opsional)',
              kind: 'textarea',
              max: 1000,
            },
          ]}
          submitLabel="Kirim pengajuan"
          successMessage="Pengajuan publikasi add-on dikirim ke Owner"
          invalidate={invalidate}
          onSubmit={(values) =>
            submitApproval({
              targetType: 'addon_publish',
              targetId: addon.id,
              requestNotes: values.maybe('requestNotes'),
            })
          }
        />
      ) : null}

      {canEdit &&
      canSubmitApproval &&
      !canManagePricing &&
      (addon.status === 'Published' || addon.status === 'Inactive') ? (
        <FormDialog
          trigger={<ActionButton>Ajukan harga</ActionButton>}
          title={`Ajukan perubahan harga · ${addon.code}`}
          description="Harga add-on aktif tidak berubah sampai disetujui Owner."
          fields={[
            {
              name: 'pricingUnit',
              label: 'Satuan harga',
              kind: 'select',
              required: true,
              options: [...UNIT_OPTIONS],
            },
            {
              name: 'unitPrice',
              label: 'Usulan harga satuan (rupiah)',
              kind: 'money',
              required: true,
            },
            {
              name: 'requestNotes',
              label: 'Alasan perubahan harga',
              kind: 'textarea',
              required: true,
              max: 1000,
            },
          ]}
          initial={{
            pricingUnit: addon.pricingUnit,
            unitPrice: addon.unitPrice ?? '',
          }}
          submitLabel="Kirim pengajuan"
          successMessage="Usulan harga add-on dikirim ke Owner"
          invalidate={invalidate}
          onSubmit={(values) =>
            submitApproval({
              targetType: 'addon_price',
              targetId: addon.id,
              proposedPayload: {
                pricingUnit: values.text('pricingUnit'),
                unitPrice: values.number('unitPrice'),
              },
              requestNotes: values.text('requestNotes'),
            })
          }
        />
      ) : null}

      {canEdit &&
      canManagePricing &&
      (addon.status === 'Draft' ||
        addon.status === 'Pending Approval' ||
        addon.status === 'Inactive') ? (
        <FormDialog
          trigger={<ActionButton variant="default">Publikasikan</ActionButton>}
          title={`Publikasikan add-on · ${addon.name}?`}
          submitLabel="Publikasikan"
          successMessage="Add-on dipublikasikan"
          invalidate={invalidate}
          onSubmit={() => publishAddon(addon.id)}
        />
      ) : null}

      {canEdit && canManagePricing && addon.status === 'Published' ? (
        <FormDialog
          trigger={<ActionButton>Nonaktifkan</ActionButton>}
          title={`Nonaktifkan add-on · ${addon.name}?`}
          fields={[{ name: 'reason', label: 'Alasan (opsional)', kind: 'textarea', max: 500 }]}
          submitLabel="Nonaktifkan"
          successMessage="Add-on dinonaktifkan"
          invalidate={invalidate}
          onSubmit={(values) => deactivateAddon(addon.id, values.maybe('reason'))}
        />
      ) : null}

      {canArchive ? (
        <FormDialog
          trigger={<ActionButton>Arsipkan</ActionButton>}
          title={`Arsipkan add-on · ${addon.name}?`}
          submitLabel="Arsipkan"
          destructive
          successMessage="Add-on diarsipkan"
          invalidate={invalidate}
          onSubmit={() => archiveAddon(addon.id)}
        />
      ) : null}
    </div>
  );
}

function AddonTable() {
  const { get } = useFilterParams();
  const canViewPrice = useCapability('packages:view_price');
  const canViewNonPublic = useCapability('packages:view_non_public');

  const search = get('search').trim();
  const category = get('kategori').trim();
  const rawScope = get('cakupan');
  const scope = rawScope === 'global' || rawScope === 'package_specific' ? rawScope : undefined;
  const rawStatus = get('status');
  const status =
    canViewNonPublic && STATUS_KEYS.has(rawStatus) ? (rawStatus as PackageStatus) : undefined;
  const archived = status === 'Archived';

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('code', { header: 'Kode' }),
        column.accessor('name', {
          header: 'Nama',
          cell: (info) => (
            <div>
              <p className="font-medium">{info.getValue()}</p>
              {info.row.original.description ? (
                <p className="text-xs text-muted-foreground">{info.row.original.description}</p>
              ) : null}
            </div>
          ),
        }),
        column.accessor('category', { header: 'Kategori' }),
        column.accessor('scope', {
          header: 'Cakupan',
          cell: (info) =>
            info.getValue() === 'package_specific'
              ? `${String(info.row.original.linkedPackages.length)} paket`
              : (ADDON_SCOPE_LABELS[info.getValue()] ?? info.getValue()),
        }),
        column.accessor('pricingUnit', {
          header: 'Satuan',
          cell: (info) => ADDON_PRICING_UNIT_LABELS[info.getValue()] ?? info.getValue(),
        }),
        column.accessor('status', {
          header: 'Status',
          cell: (info) => <PackageStatusBadge status={info.getValue()} />,
        }),
        ...(canViewPrice
          ? [
              column.accessor('unitPrice', {
                header: 'Harga',
                cell: (info) => formatRupiah(info.getValue()),
                meta: { align: 'right' },
              }),
            ]
          : []),
        column.display({
          id: 'actions',
          header: 'Aksi',
          cell: (info) => <AddonRowActions addon={info.row.original} />,
          meta: { align: 'right' },
        }),
      ]),
    [canViewPrice],
  );

  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari kode, nama, atau kategori" />
        <SelectFilter
          label="Kategori"
          name="kategori"
          allLabel="Semua kategori"
          options={[...CATEGORY_OPTIONS]}
        />
        <SelectFilter
          label="Cakupan"
          name="cakupan"
          allLabel="Semua cakupan"
          options={[...SCOPE_OPTIONS]}
        />
        {canViewNonPublic ? (
          <SelectFilter
            label="Status"
            name="status"
            allLabel="Semua aktif"
            options={[...PACKAGE_STATUS_OPTIONS]}
          />
        ) : null}
      </FilterBar>
      <DataTable
        label="Daftar add-on"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          addonListQuery({
            ...params,
            ...(search ? { search } : {}),
            ...(category ? { category } : {}),
            ...(scope ? { scope } : {}),
            ...(status ? { status } : {}),
            ...(archived ? { archived } : {}),
          })
        }
      />
    </>
  );
}

export function PackageAddonsPage() {
  const canCreate = useCan('packages', 'C');
  const canManagePricing = useCapability('packages:manage_pricing');
  const canManageDraft = useCapability('packages:draft_manage');
  const allowCreate = canCreate && (canManagePricing || canManageDraft);

  return (
    <RequirePermission module="packages">
      <PageHeader
        title="Add-on Layanan"
        description="Layanan tambahan (seperti Saxophone Kirab, Overtime, Extra Talent, dan Sound System) untuk melengkapi paket acara."
        actions={
          allowCreate ? (
            <FormDialog
              trigger={<Button>{canManagePricing ? 'Tambah add-on' : 'Buat draft add-on'}</Button>}
              title={canManagePricing ? 'Tambah add-on baru' : 'Buat draft add-on baru'}
              description={
                canManagePricing
                  ? 'Owner dapat langsung mempublikasikan add-on atau menyimpannya sebagai Draft.'
                  : 'Draft add-on perlu persetujuan Owner sebelum dipublikasikan ke katalog.'
              }
              fields={[
                { name: 'code', label: 'Kode', kind: 'text', required: true, max: 32 },
                { name: 'name', label: 'Nama add-on', kind: 'text', required: true, max: 150 },
                {
                  name: 'category',
                  label: 'Kategori',
                  kind: 'select',
                  required: true,
                  options: [...CATEGORY_OPTIONS],
                },
                { name: 'description', label: 'Deskripsi', kind: 'textarea', max: 1500 },
                {
                  name: 'pricingUnit',
                  label: 'Satuan harga',
                  kind: 'select',
                  required: true,
                  options: [...UNIT_OPTIONS],
                },
                {
                  name: 'unitPrice',
                  label: 'Harga satuan (rupiah)',
                  kind: 'money',
                  required: true,
                },
                {
                  name: 'scope',
                  label: 'Cakupan paket',
                  kind: 'select',
                  required: true,
                  options: [...SCOPE_OPTIONS],
                },
                ...(canManagePricing
                  ? ([
                      {
                        name: 'saveAsDraft',
                        label: 'Simpan sebagai Draft terlebih dahulu',
                        kind: 'checkbox',
                      },
                    ] as const)
                  : []),
              ]}
              initial={{
                category: 'Talent',
                pricingUnit: 'flat',
                scope: 'global',
              }}
              submitLabel={canManagePricing ? 'Simpan add-on' : 'Simpan draft'}
              successMessage={canManagePricing ? 'Add-on ditambahkan' : 'Draft add-on dibuat'}
              invalidate={invalidate}
              onSubmit={(values) =>
                createAddon({
                  code: values.text('code'),
                  name: values.text('name'),
                  category: values.text('category'),
                  description: values.optional('description') ?? null,
                  pricingUnit: values.text('pricingUnit') as
                    'flat' | 'per_hour' | 'per_person' | 'per_unit',
                  unitPrice: values.number('unitPrice'),
                  scope: values.text('scope') as 'global' | 'package_specific',
                  saveAsDraft: canManagePricing ? values.flag('saveAsDraft') : true,
                })
              }
            />
          ) : null
        }
      />
      <PackagesNav active="addons" />
      <Suspense>
        <AddonTable />
      </Suspense>
    </RequirePermission>
  );
}
