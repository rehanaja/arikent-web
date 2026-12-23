'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertTriangleIcon, CheckCircle2Icon, ExternalLinkIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { activityHistoryKeys } from '@/components/common/activity-history-section';
import { buildDiffRows, DiffTable } from '@/components/common/diff-table';
import { FilterBar, SelectFilter } from '@/components/common/filters';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { notificationKeys } from '@/features/notifications/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';
import { cn } from '@/lib/utils';

import {
  addonKeys,
  approvalKeys,
  approvalListQuery,
  type ApprovalStatus,
  type ApprovalTargetType,
  approveRequest,
  type PackageApproval,
  packageKeys,
  rejectApproval,
  requestApprovalRevision,
  resubmitApproval,
  withdrawApproval,
} from './api';
import { PackagesNav } from './packages-nav';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_TARGET_LABELS, ApprovalStatusBadge } from './status';

const STATUS_KEYS = new Set<string>(APPROVAL_STATUS_OPTIONS.map((item) => item.value));
const TARGET_OPTIONS = Object.entries(APPROVAL_TARGET_LABELS).map(([value, label]) => ({
  value,
  label,
}));
const TARGET_KEYS = new Set<string>(TARGET_OPTIONS.map((item) => item.value));

const invalidate = [
  approvalKeys.all,
  packageKeys.all,
  addonKeys.all,
  activityHistoryKeys.all,
  notificationKeys.all,
];

function ApprovalCard({ item }: { item: PackageApproval }) {
  const canApproveAction = useCan('packages', 'A');
  const canApproveCap = useCapability('packages:approve_change');
  const canApprove = canApproveAction || canApproveCap;
  const canSubmit = useCapability('packages:submit_approval');
  const rows = buildDiffRows(item.currentSnapshot, item.proposedPayload);
  const targetHref: Route = item.targetType.startsWith('package_')
    ? (`/packages/${item.targetId}` as Route)
    : '/packages/addons';

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {APPROVAL_TARGET_LABELS[item.targetType] ?? item.targetType}
            </span>
            <ApprovalStatusBadge status={item.status} />
            <Badge variant="outline" className="h-5 px-1.5 text-[11px]">
              Putaran #{item.roundNo}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              {item.targetCode} · {item.targetName}
            </h3>
            <Link
              href={targetHref}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'sm' }),
                'h-6 gap-1 px-2 text-xs text-primary',
              )}
            >
              Buka objek
              <ExternalLinkIcon className="size-3" aria-hidden="true" />
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            Diajukan oleh{' '}
            <span className="font-medium text-foreground">{item.requestedBy.fullName}</span> ·{' '}
            {formatDateTime(item.requestedAt)}
          </p>
          {item.requestNotes ? (
            <p className="mt-1.5 rounded-lg bg-muted/50 px-3 py-2 text-xs text-foreground">
              <span className="font-medium text-muted-foreground">Catatan pengaju:</span>{' '}
              {item.requestNotes}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {/* Aksi Owner */}
          {canApprove && item.status === 'Pending' ? (
            <>
              <FormDialog
                trigger={<ActionButton variant="default">Setujui & Terapkan</ActionButton>}
                title={`Setujui pengajuan · ${item.targetCode}?`}
                description={
                  item.isStaleBaseVersion
                    ? 'PERINGATAN: Versi paket sudah berubah sejak pengajuan ini dibuat. Pastikan Anda tetap ingin menerapkan usulan ini.'
                    : 'Perubahan akan langsung diterapkan dan dicatat dalam Audit Log.'
                }
                fields={[
                  {
                    name: 'decisionNotes',
                    label: 'Catatan persetujuan (opsional)',
                    kind: 'textarea',
                    max: 1000,
                  },
                  ...(item.isStaleBaseVersion
                    ? ([
                        {
                          name: 'forceStale',
                          label: 'Saya mengerti versi dasar sudah berubah dan tetap menyetujui',
                          kind: 'checkbox',
                        },
                      ] as const)
                    : []),
                ]}
                submitLabel="Setujui & Terapkan"
                successMessage="Pengajuan disetujui dan diterapkan"
                invalidate={invalidate}
                onSubmit={(values) =>
                  approveRequest(item.id, {
                    decisionNotes: values.maybe('decisionNotes'),
                    forceStale: item.isStaleBaseVersion ? values.flag('forceStale') : false,
                  })
                }
              />
              <FormDialog
                trigger={<ActionButton>Minta revisi</ActionButton>}
                title={`Minta revisi · ${item.targetCode}`}
                description="Pengajuan akan dikembalikan ke pengaju agar dapat diperbaiki dan diajukan ulang."
                fields={[
                  {
                    name: 'reason',
                    label: 'Catatan revisi (wajib)',
                    kind: 'textarea',
                    required: true,
                    max: 1000,
                  },
                ]}
                submitLabel="Kirim permintaan revisi"
                successMessage="Permintaan revisi dikirim"
                invalidate={invalidate}
                onSubmit={(values) => requestApprovalRevision(item.id, values.text('reason'))}
              />
              <FormDialog
                trigger={<ActionButton>Tolak</ActionButton>}
                title={`Tolak pengajuan · ${item.targetCode}`}
                description="Pengajuan akan ditutup sebagai Ditolak; versi aktif tidak berubah."
                fields={[
                  {
                    name: 'reason',
                    label: 'Alasan penolakan (wajib)',
                    kind: 'textarea',
                    required: true,
                    max: 1000,
                  },
                ]}
                submitLabel="Tolak pengajuan"
                destructive
                successMessage="Pengajuan ditolak"
                invalidate={invalidate}
                onSubmit={(values) => rejectApproval(item.id, values.text('reason'))}
              />
            </>
          ) : null}

          {/* Aksi Admin Marketing */}
          {canSubmit && item.status === 'Revision Required' ? (
            <FormDialog
              trigger={<ActionButton variant="default">Ajukan ulang</ActionButton>}
              title={`Ajukan ulang · ${item.targetCode}`}
              description="Pastikan draf paket/add-on sudah diperbaiki sesuai catatan Owner sebelum mengajukan ulang."
              fields={[
                {
                  name: 'requestNotes',
                  label: 'Catatan perbaikan untuk Owner',
                  kind: 'textarea',
                  required: true,
                  max: 1000,
                },
              ]}
              submitLabel="Kirim ulang ke Owner"
              successMessage="Pengajuan dikirim ulang"
              invalidate={invalidate}
              onSubmit={(values) =>
                resubmitApproval(item.id, { requestNotes: values.text('requestNotes') })
              }
            />
          ) : null}

          {canSubmit && (item.status === 'Pending' || item.status === 'Revision Required') ? (
            <FormDialog
              trigger={<ActionButton>Tarik pengajuan</ActionButton>}
              title={`Tarik pengajuan · ${item.targetCode}?`}
              description="Pengajuan akan dibatalkan dan draf (jika baru) kembali ke status Draft."
              submitLabel="Tarik pengajuan"
              destructive
              successMessage="Pengajuan ditarik"
              invalidate={invalidate}
              onSubmit={() => withdrawApproval(item.id)}
            />
          ) : null}
        </div>
      </div>

      {item.isStaleBaseVersion ? (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Versi aktif paket telah berubah sejak pengajuan ini dibuat. Periksa perbandingan di
            bawah ini sebelum menyetujui.
          </span>
        </div>
      ) : null}

      <DiffTable rows={rows} />

      {item.reviewedBy ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5 text-xs text-muted-foreground">
          <CheckCircle2Icon className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Ditinjau oleh{' '}
            <span className="font-medium text-foreground">{item.reviewedBy.fullName}</span>
            {item.reviewedAt ? ` · ${formatDateTime(item.reviewedAt)}` : ''}
          </span>
          {item.decisionNotes ? (
            <span className="w-full text-foreground">
              <span className="font-medium text-muted-foreground">Catatan keputusan:</span>{' '}
              {item.decisionNotes}
            </span>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

function ApprovalList() {
  const { get } = useFilterParams();
  const rawStatus = get('status');
  const status = STATUS_KEYS.has(rawStatus) ? (rawStatus as ApprovalStatus) : undefined;
  const rawTarget = get('jenis');
  const targetType = TARGET_KEYS.has(rawTarget) ? (rawTarget as ApprovalTargetType) : undefined;

  const list = useQuery(
    approvalListQuery({
      page: 1,
      limit: 50,
      ...(status ? { status } : {}),
      ...(targetType ? { targetType } : {}),
    }),
  );

  return (
    <Section
      title="Daftar pengajuan persetujuan"
      description="Setiap perubahan harga, komposisi paket aktif, atau publikasi baru melewati peninjauan Owner."
    >
      <FilterBar>
        <SelectFilter
          label="Status"
          name="status"
          allLabel="Semua status"
          options={[...APPROVAL_STATUS_OPTIONS]}
        />
        <SelectFilter
          label="Jenis pengajuan"
          name="jenis"
          allLabel="Semua jenis"
          options={TARGET_OPTIONS}
        />
      </FilterBar>

      <QueryState query={list}>
        {(page) =>
          page.items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Tidak ada pengajuan persetujuan untuk filter ini.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {page.items.map((item) => (
                <ApprovalCard key={item.id} item={item} />
              ))}
            </ul>
          )
        }
      </QueryState>
    </Section>
  );
}

export function PackageApprovalsPage() {
  const canApproveAction = useCan('packages', 'A');
  const canApproveCap = useCapability('packages:approve_change');
  const canApprove = canApproveAction || canApproveCap;
  return (
    <RequirePermission module="packages">
      <PageHeader
        title={canApprove ? 'Antrean Approval Katalog' : 'Status Pengajuan Katalog'}
        description="Tinjau dan kelola pengajuan publikasi paket baru, perubahan harga/komposisi versi, dan add-on."
      />
      <PackagesNav active="approvals" />
      <Suspense>
        <ApprovalList />
      </Suspense>
    </RequirePermission>
  );
}
