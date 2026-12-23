'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertCircleIcon, InfoIcon, SparklesIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { campaignListQuery } from '@/features/marketing/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

import {
  addonListQuery,
  addPackageVersion,
  approvalKeys,
  archivePackage,
  deactivatePackage,
  type PackageDetail as Detail,
  packageKeys,
  packageQuery,
  publishPackage,
  submitApproval,
  updatePackage,
  updatePackageDraft,
} from './api';
import { formatComposition, orderedCompositionItems } from './composition';
import { formatHighlights, parseHighlights, useVersionFields, versionBody } from './package-fields';
import {
  ADDON_PRICING_UNIT_LABELS,
  ADDON_SCOPE_LABELS,
  APPROVAL_TARGET_LABELS,
  ApprovalStatusBadge,
  PackageStatusBadge,
} from './status';

const invalidate = [packageKeys.all, approvalKeys.all, activityHistoryKeys.all];

type PackageTab = 'info' | 'addons' | 'history';

function Actions({ data }: { data: Detail }) {
  const canEdit = useCan('packages', 'E');
  const canArchive = useCan('packages', 'D');
  const canManagePricing = useCapability('packages:manage_pricing');
  const hasEditInfo = useCapability('packages:edit_info');
  const hasManageDraft = useCapability('packages:draft_manage');
  const canEditInfo = canManagePricing || hasEditInfo;
  const canManageDraft = canManagePricing || hasManageDraft;
  const canSubmitApproval = useCapability('packages:submit_approval');
  const versionFields = useVersionFields();

  const current = data.currentVersion;
  const draft = data.draftPayload as {
    publicPrice?: number | null;
    composition?: Record<string, unknown>;
    dpPolicyId?: string | null;
    settlementPolicyId?: string | null;
  } | null;

  if (data.status === 'Archived' || data.archivedAt) {
    return <PackageStatusBadge status="Archived" />;
  }

  return (
    <>
      <PackageStatusBadge status={data.status} />

      {/* Edit info deskriptif & pemasaran (Owner & Admin Marketing, tanpa approval) */}
      {canEdit && canEditInfo ? (
        <FormDialog
          trigger={<ActionButton>Ubah info</ActionButton>}
          title="Ubah informasi & pemasaran paket"
          description="Perubahan deskripsi, highlight, dan catatan promo tersimpan langsung tanpa perlu persetujuan Owner."
          fields={[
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
                    name: 'isPublic',
                    label: 'Tampilkan sebagai paket publik',
                    kind: 'checkbox',
                  },
                ] as const)
              : []),
          ]}
          initial={{
            name: data.name,
            description: data.description ?? '',
            marketingHighlights: formatHighlights(data.marketingHighlights),
            promoNotes: data.promoNotes ?? '',
            isPublic: data.isPublic,
          }}
          submitLabel="Simpan"
          invalidate={invalidate}
          onSubmit={(values) =>
            updatePackage(data.id, {
              name: values.text('name'),
              description: values.optional('description') ?? null,
              marketingHighlights: parseHighlights(values.text('marketingHighlights')),
              promoNotes: values.optional('promoNotes') ?? null,
              ...(canManagePricing ? { isPublic: values.flag('isPublic') } : {}),
            })
          }
        />
      ) : null}

      {/* Edit draf harga & komposisi saat status masih Draft */}
      {canEdit && canManageDraft && data.status === 'Draft' && versionFields ? (
        <FormDialog
          trigger={<ActionButton>Ubah draf harga</ActionButton>}
          title="Ubah draf harga & komposisi"
          description="Selama status masih Draft, harga dan komposisi dapat diubah langsung."
          fields={versionFields}
          initial={{
            publicPrice: draft?.publicPrice ?? '',
            composition: draft?.composition ? formatComposition(draft.composition) : '',
            dpPolicyId: draft?.dpPolicyId ?? '',
            settlementPolicyId: draft?.settlementPolicyId ?? '',
          }}
          submitLabel="Simpan draf"
          invalidate={invalidate}
          onSubmit={(values) =>
            updatePackageDraft(data.id, versionBody(values, draft?.composition))
          }
        />
      ) : null}

      {/* Admin Marketing mengajukan publikasi paket Draft ke Owner */}
      {canEdit && canSubmitApproval && !canManagePricing && data.status === 'Draft' ? (
        <FormDialog
          trigger={<ActionButton variant="default">Ajukan publikasi</ActionButton>}
          title="Ajukan publikasi paket ke Owner?"
          description="Status paket akan berpindah ke Menunggu Approval hingga ditinjau Owner."
          fields={[
            {
              name: 'requestNotes',
              label: 'Catatan pengajuan untuk Owner (opsional)',
              kind: 'textarea',
              max: 1000,
            },
          ]}
          submitLabel="Kirim pengajuan"
          successMessage="Pengajuan publikasi dikirim ke Owner"
          invalidate={invalidate}
          onSubmit={(values) =>
            submitApproval({
              targetType: 'package_publish',
              targetId: data.id,
              requestNotes: values.maybe('requestNotes'),
            })
          }
        />
      ) : null}

      {/* Admin Marketing mengajukan perubahan harga/komposisi paket Published/Inactive */}
      {canEdit &&
      canSubmitApproval &&
      !canManagePricing &&
      (data.status === 'Published' || data.status === 'Inactive') &&
      !data.pendingApproval &&
      versionFields ? (
        <FormDialog
          trigger={<ActionButton variant="default">Ajukan perubahan</ActionButton>}
          title="Ajukan perubahan harga atau komposisi"
          description="Versi aktif saat ini tetap berlaku sampai Owner menyetujui usulan Anda."
          fields={[
            ...versionFields,
            {
              name: 'requestNotes',
              label: 'Alasan / catatan pengajuan untuk Owner',
              kind: 'textarea',
              required: true,
              max: 1000,
            },
          ]}
          initial={{
            publicPrice: current?.publicPrice ?? '',
            composition: current ? formatComposition(current.composition) : '',
            dpPolicyId: current?.dpPolicy?.id ?? '',
            settlementPolicyId: current?.settlementPolicy?.id ?? '',
          }}
          submitLabel="Kirim pengajuan"
          successMessage="Usulan perubahan dikirim ke Owner"
          invalidate={invalidate}
          onSubmit={(values) =>
            submitApproval({
              targetType: 'package_version',
              targetId: data.id,
              proposedPayload: versionBody(values, current?.composition),
              requestNotes: values.text('requestNotes'),
            })
          }
        />
      ) : null}

      {/* Owner: publikasikan Draft/Pending Approval atau aktifkan kembali Inactive */}
      {canEdit &&
      canManagePricing &&
      (data.status === 'Draft' ||
        data.status === 'Pending Approval' ||
        data.status === 'Inactive') ? (
        <FormDialog
          trigger={
            <ActionButton variant="default">
              {data.status === 'Inactive' ? 'Aktifkan kembali' : 'Publikasikan'}
            </ActionButton>
          }
          title={
            data.status === 'Inactive' ? 'Aktifkan kembali paket ini?' : 'Publikasikan paket ini?'
          }
          description="Paket berstatus Published akan tersedia untuk dipilih pada Inquiry dan penawaran baru."
          submitLabel={data.status === 'Inactive' ? 'Aktifkan' : 'Publikasikan'}
          successMessage="Paket dipublikasikan"
          invalidate={invalidate}
          onSubmit={() => publishPackage(data.id)}
        />
      ) : null}

      {/* Owner: buat versi baru langsung pada paket Published/Inactive */}
      {canEdit &&
      canManagePricing &&
      (data.status === 'Published' || data.status === 'Inactive') &&
      versionFields ? (
        <FormDialog
          trigger={<ActionButton>Versi baru</ActionButton>}
          title="Buat versi baru"
          description="Inquiry dan booking lama tetap memakai versinya sendiri."
          fields={versionFields}
          initial={{
            publicPrice: current?.publicPrice ?? '',
            composition: current ? formatComposition(current.composition) : '',
            dpPolicyId: current?.dpPolicy?.id ?? '',
            settlementPolicyId: current?.settlementPolicy?.id ?? '',
          }}
          submitLabel="Simpan versi"
          invalidate={invalidate}
          onSubmit={(values) =>
            addPackageVersion(data.id, versionBody(values, current?.composition))
          }
        />
      ) : null}

      {/* Owner: nonaktifkan paket Published */}
      {canEdit && canManagePricing && data.status === 'Published' ? (
        <FormDialog
          trigger={<ActionButton>Nonaktifkan</ActionButton>}
          title="Nonaktifkan paket ini?"
          description="Paket tidak lagi muncul untuk Inquiry baru, namun transaksi dan booking lama tidak terpengaruh."
          fields={[
            {
              name: 'reason',
              label: 'Alasan penonaktifan (opsional)',
              kind: 'textarea',
              max: 500,
            },
          ]}
          submitLabel="Nonaktifkan"
          successMessage="Paket dinonaktifkan"
          invalidate={invalidate}
          onSubmit={(values) => deactivatePackage(data.id, values.maybe('reason'))}
        />
      ) : null}

      {/* Owner: arsipkan */}
      {canArchive ? (
        <FormDialog
          trigger={<ActionButton>Arsipkan</ActionButton>}
          title="Arsipkan paket?"
          description="Paket yang diarsipkan bersifat baca saja secara permanen."
          submitLabel="Arsipkan"
          destructive
          successMessage="Paket diarsipkan"
          invalidate={invalidate}
          onSubmit={() => archivePackage(data.id)}
        />
      ) : null}
    </>
  );
}

function LinkedCampaigns({ packageId }: { packageId: string }) {
  const campaigns = useQuery({
    ...campaignListQuery({ page: 1, limit: 50 }),
    throwOnError: false,
  });
  const linked = (campaigns.data?.items ?? []).filter((campaign) =>
    campaign.packages.some((pkg) => pkg.id === packageId),
  );
  return (
    <Section title="Tautan marketing">
      {campaigns.isPending ? (
        <p className="text-sm text-muted-foreground">Memuat tautan campaign…</p>
      ) : linked.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum tertaut ke campaign.</p>
      ) : (
        <ul className="divide-y divide-border">
          {linked.map((campaign) => (
            <li
              key={campaign.id}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">Campaign · {campaign.name}</p>
                <p className="text-xs text-muted-foreground">Menggunakan paket ini</p>
              </div>
              <Link
                href={`/marketing/campaigns/${campaign.id}` as Route}
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-xs')}
              >
                Buka
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function PackageAddonsTab({
  packageId,
  canViewPrice,
}: {
  packageId: string;
  canViewPrice: boolean;
}) {
  const addons = useQuery(addonListQuery({ page: 1, limit: 50, packageId, publishedOnly: true }));

  return (
    <Section
      title="Add-on tersedia untuk paket ini"
      description="Mencakup add-on lintas semua paket (global) dan add-on khusus yang ditautkan ke paket ini."
      actions={
        <Link
          href="/packages/addons"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'text-xs')}
        >
          Kelola katalog Add-on
        </Link>
      }
    >
      <QueryState query={addons}>
        {(page) => (
          <ListTable
            label="Add-on tersedia"
            rows={page.items}
            rowKey={(row) => row.id}
            empty="Belum ada add-on aktif untuk paket ini."
            columns={[
              { header: 'Kode', cell: (row) => row.code },
              {
                header: 'Nama',
                cell: (row) => (
                  <div>
                    <p className="font-medium">{row.name}</p>
                    {row.description ? (
                      <p className="text-xs text-muted-foreground">{row.description}</p>
                    ) : null}
                  </div>
                ),
              },
              { header: 'Kategori', cell: (row) => row.category },
              {
                header: 'Cakupan',
                cell: (row) => ADDON_SCOPE_LABELS[row.scope] ?? row.scope,
              },
              {
                header: 'Satuan',
                cell: (row) => ADDON_PRICING_UNIT_LABELS[row.pricingUnit] ?? row.pricingUnit,
              },
              ...(canViewPrice
                ? [
                    {
                      header: 'Harga',
                      cell: (row: (typeof page.items)[number]) => formatRupiah(row.unitPrice),
                      align: 'right' as const,
                    },
                  ]
                : []),
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

export function PackageDetail({ id }: { id: string }) {
  const [tab, setTab] = useState<PackageTab>('info');
  const detail = useQuery(packageQuery(id));
  const canEdit = useCan('packages', 'E');
  const canMarketing = useCan('marketing', 'V');
  const canViewPrice = useCapability('packages:view_price');
  const canViewInternal = useCapability('packages:view_internal');
  const canViewNonPublic = useCapability('packages:view_non_public');

  return (
    <RequirePermission module="packages">
      <QueryState query={detail}>
        {(data) => {
          const showVersions = canViewInternal || data.versions.length > 0;
          const draft: Record<string, unknown> | null = data.draftPayload;
          const draftPrice = typeof draft?.publicPrice === 'number' ? draft.publicPrice : null;
          const draftComposition: object =
            draft?.composition && typeof draft.composition === 'object' ? draft.composition : {};

          return (
            <>
              <PageHeader
                title={`Paket · ${data.name}`}
                description={`Informasi paket dan promo · ${data.code}`}
                actions={<Actions data={data} />}
              />

              <AttributionBar
                createdBy={data.createdBy}
                createdAt={data.createdAt}
                updatedBy={data.updatedBy}
                updatedAt={data.updatedAt}
              />

              {data.pendingApproval ? (
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <AlertCircleIcon
                      className="mt-0.5 size-4 shrink-0 text-warning-foreground"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {APPROVAL_TARGET_LABELS[data.pendingApproval.targetType] ??
                            data.pendingApproval.targetType}
                        </span>
                        <ApprovalStatusBadge status={data.pendingApproval.status} />
                        <Badge variant="outline" className="text-[11px]">
                          Putaran #{data.pendingApproval.roundNo}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Diajukan oleh {data.pendingApproval.requestedByName} ·{' '}
                        {formatDateTime(data.pendingApproval.requestedAt)}
                      </p>
                      {data.pendingApproval.decisionNotes ? (
                        <p className="text-xs text-foreground">
                          <span className="font-medium">Catatan Owner:</span>{' '}
                          {data.pendingApproval.decisionNotes}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <Link
                    href="/packages/approvals"
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'text-xs')}
                  >
                    Buka Antrean Approval
                  </Link>
                </div>
              ) : null}

              <div
                role="tablist"
                aria-label="Bagian detail paket"
                className="flex gap-1 overflow-x-auto border-b border-border pb-2"
              >
                {(
                  [
                    ['info', 'Informasi'],
                    ['addons', 'Add-on Tersedia'],
                    ['history', 'Riwayat perubahan'],
                  ] as const
                ).map(([key, label]) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setTab(key);
                      }}
                      className={cn(
                        'shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'bg-selected text-primary'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {tab === 'info' ? (
                <>
                  <div
                    className={cn(
                      'grid items-start gap-4',
                      canMarketing ? 'lg:grid-cols-[1.6fr_1fr]' : undefined,
                    )}
                  >
                    <div className="flex flex-col gap-4">
                      {data.currentVersion ? (
                        <Section title="Informasi paket/promo">
                          <Details
                            items={[
                              ['Kode', data.code],
                              ...(canViewNonPublic
                                ? ([
                                    ['Jenis', data.isPublic ? 'Paket Publik' : 'Paket Internal'],
                                  ] as [string, string][])
                                : []),
                              ['Versi berlaku', `v${String(data.currentVersion.versionNo)}`],
                              ...(canViewPrice
                                ? ([
                                    [
                                      'Harga jual paket',
                                      formatRupiah(data.currentVersion.publicPrice),
                                    ],
                                  ] as [string, string][])
                                : []),
                              ...(canViewInternal
                                ? ([
                                    ['Kebijakan DP', data.currentVersion.dpPolicy?.name],
                                    [
                                      'Kebijakan pelunasan',
                                      data.currentVersion.settlementPolicy?.name,
                                    ],
                                  ] as [string, string | undefined][])
                                : []),
                              ['Deskripsi', data.description],
                              ['Catatan promo', data.promoNotes],
                              ...orderedCompositionItems(data.currentVersion.composition),
                            ]}
                          />
                        </Section>
                      ) : (
                        <Section
                          title="Draf paket (belum dipublikasikan)"
                          description="Data harga dan komposisi di bawah ini masih berupa draf dan belum dapat digunakan pada Inquiry."
                        >
                          <Details
                            items={[
                              ['Kode', data.code],
                              ...(canViewPrice
                                ? ([['Usulan harga jual', formatRupiah(draftPrice)]] as [
                                    string,
                                    string,
                                  ][])
                                : []),
                              ['Deskripsi', data.description],
                              ['Catatan promo', data.promoNotes],
                              ...orderedCompositionItems(draftComposition),
                            ]}
                          />
                        </Section>
                      )}

                      {data.marketingHighlights.length > 0 ? (
                        <Section title="Highlight keunggulan">
                          <ul className="flex flex-col gap-1.5 text-sm">
                            {data.marketingHighlights.map((item) => (
                              <li key={item} className="flex items-start gap-2">
                                <SparklesIcon
                                  className="mt-0.5 size-3.5 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </Section>
                      ) : null}
                    </div>

                    {canMarketing ? <LinkedCampaigns packageId={data.id} /> : null}
                  </div>

                  {!canEdit ? (
                    <div className="flex items-start gap-2 rounded-lg bg-info px-4 py-3 text-xs leading-4 text-info-foreground">
                      <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <p>
                        {canViewPrice
                          ? 'Anda melihat informasi dan harga jual paket sesuai hak akses Anda. Biaya internal, honor pemain, biaya vendor dan margin tidak ditampilkan.'
                          : 'Anda melihat informasi dan komposisi teknis paket untuk operasional. Harga jual, biaya internal, honor pemain dan margin tidak ditampilkan.'}
                      </p>
                    </div>
                  ) : null}
                </>
              ) : tab === 'addons' ? (
                <PackageAddonsTab packageId={data.id} canViewPrice={canViewPrice} />
              ) : (
                <div className="flex flex-col gap-4">
                  {showVersions ? (
                    <Section title="Riwayat versi">
                      <ListTable
                        label="Riwayat versi"
                        rows={data.versions}
                        rowKey={(row) => row.id}
                        empty="Belum ada riwayat versi."
                        columns={[
                          { header: 'Versi', cell: (row) => `v${String(row.versionNo)}` },
                          {
                            header: 'Berlaku sejak',
                            cell: (row) => formatDateTime(row.effectiveFrom),
                          },
                          ...(canViewPrice
                            ? [
                                {
                                  header: 'Harga',
                                  cell: (row: Detail['versions'][number]) =>
                                    formatRupiah(row.publicPrice),
                                  align: 'right' as const,
                                },
                              ]
                            : []),
                        ]}
                      />
                    </Section>
                  ) : null}
                  <ActivityHistorySection objectType="package" objectId={data.id} />
                </div>
              )}
            </>
          );
        }}
      </QueryState>
    </RequirePermission>
  );
}
