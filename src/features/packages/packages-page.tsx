'use client';

import { queryOptions } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Suspense, useMemo } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { api, unwrap } from '@/lib/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatRupiah } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';
import { cn } from '@/lib/utils';

import { createPackage, type Package, packageKeys, type PackageStatus } from './api';
import {
  matchesPackageTier,
  PACKAGE_TIER_FILTERS,
  type PackageTierFilter,
  packageTierBadge,
} from './composition';
import { parseHighlights, useVersionFields, versionBody } from './package-fields';
import { PackagesNav } from './packages-nav';
import { PACKAGE_STATUS_OPTIONS, PackageStatusBadge } from './status';

const column = createDataColumns<Package>();
const TIER_KEYS = new Set<string>(PACKAGE_TIER_FILTERS.map((item) => item.key));
const STATUS_KEYS = new Set<string>(PACKAGE_STATUS_OPTIONS.map((item) => item.value));

function filteredPackageQuery(
  params: {
    page: number;
    limit: number;
    search?: string;
    status?: PackageStatus;
    archived?: boolean;
  },
  tier: PackageTierFilter,
) {
  return queryOptions({
    queryKey: packageKeys.list({ ...params, tier }),
    queryFn: async ({ signal }) => {
      if (tier === 'all') {
        return unwrap(api.GET('/api/v1/packages', { params: { query: params }, signal }));
      }
      const response = await unwrap(
        api.GET('/api/v1/packages', {
          params: {
            query: {
              page: 1,
              limit: 100,
              ...(params.search ? { search: params.search } : {}),
              ...(params.status ? { status: params.status } : {}),
              ...(params.archived ? { archived: params.archived } : {}),
            },
          },
          signal,
        }),
      );
      const matched = response.items.filter((item) => matchesPackageTier(item, tier));
      const total = matched.length;
      const totalPages = Math.max(1, Math.ceil(total / params.limit));
      const start = (params.page - 1) * params.limit;
      return {
        items: matched.slice(start, start + params.limit),
        meta: {
          page: params.page,
          limit: params.limit,
          total,
          totalPages,
          hasNext: params.page < totalPages,
          hasPrev: params.page > 1,
        },
      };
    },
  });
}

function packagePriceValue(pkg: Package): number | null {
  if (pkg.currentVersion?.publicPrice !== undefined && pkg.currentVersion.publicPrice !== null) {
    return pkg.currentVersion.publicPrice;
  }
  const draftPrice = pkg.draftPayload?.publicPrice;
  return typeof draftPrice === 'number' ? draftPrice : null;
}

function PackageTable() {
  const { get, set } = useFilterParams();
  const canViewPrice = useCapability('packages:view_price');
  const canViewNonPublic = useCapability('packages:view_non_public');
  const search = get('search').trim();
  const rawStatus = get('status');
  const status =
    canViewNonPublic && STATUS_KEYS.has(rawStatus) ? (rawStatus as PackageStatus) : undefined;
  const archived = canViewNonPublic && (get('arsip') === 'ya' || status === 'Archived');
  const rawTier = get('tier');
  const tier: PackageTierFilter = TIER_KEYS.has(rawTier) ? (rawTier as PackageTierFilter) : 'all';

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor('code', { header: 'Kode' }),
        column.accessor('name', {
          header: 'Nama',
          cell: (info) => (
            <TextLink href={`/packages/${info.row.original.id}`}>{info.getValue()}</TextLink>
          ),
        }),
        column.display({
          id: 'tier',
          header: 'Kategori',
          cell: (info) => {
            const comp =
              info.row.original.currentVersion?.composition ??
              info.row.original.draftPayload?.composition;
            const badge = packageTierBadge(info.row.original.code, comp);
            return badge ? <StatusBadge tone={badge.tone} label={badge.label} /> : '—';
          },
        }),
        column.accessor('status', {
          header: 'Status',
          cell: (info) => <PackageStatusBadge status={info.getValue()} />,
        }),
        ...(canViewPrice
          ? [
              column.display({
                id: 'price',
                header: 'Harga',
                cell: (info) => formatRupiah(packagePriceValue(info.row.original)),
                meta: { align: 'right' },
              }),
            ]
          : []),
      ]),
    [canViewPrice],
  );

  return (
    <>
      <div
        role="group"
        aria-label="Filter kategori paket"
        className="flex flex-wrap items-center gap-1.5"
      >
        {PACKAGE_TIER_FILTERS.map((item) => {
          const active = tier === item.key;
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                set('tier', item.key === 'all' ? '' : item.key);
              }}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'border-primary bg-selected text-primary'
                  : 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <FilterBar>
        <SearchFilter label="Cari nama atau kode" />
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
        label="Daftar paket"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) =>
          filteredPackageQuery(
            {
              ...params,
              ...(search ? { search } : {}),
              ...(status ? { status } : {}),
              ...(archived ? { archived } : {}),
            },
            tier,
          )
        }
      />
    </>
  );
}

export function PackagesPage() {
  const router = useRouter();
  const canCreate = useCan('packages', 'C');
  const canManagePricing = useCapability('packages:manage_pricing');
  const canManageDraft = useCapability('packages:draft_manage');
  const allowCreate = canCreate && (canManagePricing || canManageDraft);
  const versionFields = useVersionFields();

  return (
    <RequirePermission module="packages">
      <PageHeader
        title="Packages"
        description="Katalog paket acara Gold, Platinum, MC, dan Sound System beserta add-on, versi, dan persetujuan."
        actions={
          allowCreate && versionFields ? (
            <FormDialog
              trigger={<Button>{canManagePricing ? 'Tambah paket' : 'Buat draft paket'}</Button>}
              title={canManagePricing ? 'Tambah paket baru' : 'Buat draft paket baru'}
              description={
                canManagePricing
                  ? 'Owner dapat mempublikasikan paket langsung atau menyimpannya sebagai Draft.'
                  : 'Draft paket dapat dilengkapi terlebih dahulu sebelum diajukan ke Owner untuk dipublikasikan.'
              }
              fields={[
                { name: 'code', label: 'Kode', kind: 'text', required: true, max: 32 },
                { name: 'name', label: 'Nama paket', kind: 'text', required: true, max: 150 },
                {
                  name: 'description',
                  label: 'Deskripsi pemasaran',
                  kind: 'textarea',
                  max: 2000,
                },
                {
                  name: 'marketingHighlights',
                  label: 'Highlight keunggulan (satu per baris)',
                  kind: 'textarea',
                  max: 1500,
                },
                { name: 'promoNotes', label: 'Catatan promo', kind: 'textarea', max: 1000 },
                ...(canManagePricing
                  ? ([
                      {
                        name: 'saveAsDraft',
                        label: 'Simpan sebagai Draft terlebih dahulu (belum dipublikasikan)',
                        kind: 'checkbox',
                      },
                    ] as const)
                  : []),
                ...versionFields,
              ]}
              submitLabel={canManagePricing ? 'Simpan paket' : 'Simpan draft'}
              successMessage={canManagePricing ? 'Paket ditambahkan' : 'Draft paket dibuat'}
              invalidate={[packageKeys.all]}
              onSubmit={async (values) => {
                const created = await createPackage({
                  code: values.text('code'),
                  name: values.text('name'),
                  description: values.optional('description') ?? null,
                  marketingHighlights: parseHighlights(values.text('marketingHighlights')),
                  promoNotes: values.optional('promoNotes') ?? null,
                  saveAsDraft: canManagePricing ? values.flag('saveAsDraft') : true,
                  isPublic: canManagePricing ? !values.flag('saveAsDraft') : false,
                  version: versionBody(values),
                });
                router.push(`/packages/${created.id}`);
              }}
            />
          ) : null
        }
      />
      <PackagesNav active="catalog" />
      <Suspense>
        <PackageTable />
      </Suspense>
    </RequirePermission>
  );
}
