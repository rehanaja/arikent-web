'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';
import { ChevronDownIcon, ChevronUpIcon, HistoryIcon, LockIcon } from 'lucide-react';
import { useState } from 'react';

import { Section } from '@/components/common/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { createQueryKeys } from '@/lib/query';

import { buildDiffRows, DiffTable } from './diff-table';

export type ActivityObjectType =
  | 'client'
  | 'vendor'
  | 'inquiry'
  | 'booking'
  | 'package'
  | 'package_addon'
  | 'package_approval'
  | 'promotion'
  | 'quotation'
  | 'event'
  | 'invoice'
  | 'transaction'
  | 'vendor_usage'
  | 'campaign'
  | 'promo_activity'
  | 'content_idea'
  | 'content_schedule';

export type ActivityHistoryItem = ApiSchema<'ActivityHistoryItemDto'>;

export const activityHistoryKeys = createQueryKeys('activity-history');

export const activityHistoryQuery = (
  objectType: ActivityObjectType,
  objectId: string,
  page = 1,
  limit = 20,
) =>
  queryOptions({
    queryKey: activityHistoryKeys.list({ objectType, objectId, page, limit }),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/activity-history', {
          params: { query: { objectType, objectId, page, limit } },
          signal,
        }),
      ),
    meta: { errorToast: false },
  });

const ACTION_LABELS: Record<string, string> = {
  'client.created': 'Klien dibuat',
  'client.updated': 'Data klien diperbarui',
  'client.archived': 'Klien diarsipkan',
  'vendor.created': 'Vendor dibuat',
  'vendor.updated': 'Data vendor diperbarui',
  'vendor.archived': 'Vendor diarsipkan',
  'vendor_usage.created': 'Pemakaian vendor diajukan',
  'vendor_usage.schedule_confirmed': 'Jadwal vendor dikonfirmasi',
  'vendor_usage.status_changed': 'Status pemakaian vendor diubah',
  'inquiry.created': 'Inquiry dibuat',
  'inquiry.updated': 'Inquiry diperbarui',
  'inquiry.status_changed': 'Status inquiry diubah',
  'inquiry.reassigned': 'PIC inquiry dialihkan',
  'inquiry.archived': 'Inquiry diarsipkan',
  'inquiry.converted': 'Inquiry dikonversi menjadi booking',
  'booking.reassigned': 'PIC booking dialihkan',
  'booking.cancelled': 'Booking dibatalkan',
  'booking.completed': 'Booking selesai',
  'booking.reopened': 'Booking dibuka kembali',
  'booking.event_rescheduled': 'Jadwal acara diubah',
  'package.created': 'Paket dibuat',
  'package.updated': 'Informasi paket diperbarui',
  'package.draft_updated': 'Draf harga & komposisi diperbarui',
  'package.status_changed': 'Status publikasi paket diubah',
  'package.version_created': 'Versi paket baru dibuat',
  'package.archived': 'Paket diarsipkan',
  'package_addon.created': 'Add-on dibuat',
  'package_addon.updated': 'Informasi add-on diperbarui',
  'package_addon.price_changed': 'Harga add-on diubah',
  'package_addon.status_changed': 'Status add-on diubah',
  'package_addon.archived': 'Add-on diarsipkan',
  'package_approval.submitted': 'Pengajuan persetujuan katalog dikirim',
  'package_approval.withdrawn': 'Pengajuan persetujuan ditarik',
  'package_approval.approved': 'Pengajuan persetujuan disetujui',
  'package_approval.revision_requested': 'Revisi pengajuan diminta',
  'package_approval.rejected': 'Pengajuan persetujuan ditolak',
  'promotion.created': 'Promosi dibuat',
  'promotion.updated': 'Promosi diperbarui',
  'promotion.activated': 'Promosi diaktifkan',
  'promotion.paused': 'Promosi dijeda',
  'promotion.archived': 'Promosi diarsipkan',
  'quotation.created': 'Quotation dibuat',
  'quotation.version_created': 'Revisi quotation dibuat',
  'quotation.discount_approved': 'Diskon quotation disetujui',
  'quotation.discount_rejected': 'Diskon quotation ditolak',
  'quotation.sent': 'Quotation dikirim ke klien',
  'quotation.accepted': 'Quotation disetujui klien',
  'quotation.cancelled': 'Quotation dibatalkan',
  'invoice.created': 'Invoice dibuat',
  'invoice.draft_updated': 'Draf invoice diperbarui',
  'invoice.revision_drafted': 'Draf revisi invoice dibuat',
  'invoice.revision_draft_discarded': 'Draf revisi dibuang',
  'invoice.issued': 'Invoice diterbitkan',
  'invoice.voided': 'Invoice di-Void',
  'down_payment.created': 'DP dicatat',
  'down_payment.updated': 'DP diperbarui',
  'down_payment.status_changed': 'Status DP diubah',
  'payment.created': 'Pembayaran dicatat',
  'payment.updated': 'Pembayaran diperbarui',
  'payment.status_changed': 'Status pembayaran diubah',
  'refund.created': 'Refund dicatat',
  'transaction.created': 'Transaksi dicatat',
  'transaction.updated': 'Transaksi diperbarui',
  'transaction.status_changed': 'Status transaksi diubah',
  'transaction.proof_attached': 'Bukti transaksi diunggah',
  'event.operations_updated': 'Data operasional acara diperbarui',
  'event.checklist_updated': 'Checklist kesiapan diperbarui',
  'campaign.created': 'Campaign dibuat',
  'campaign.updated': 'Campaign diperbarui',
  'campaign.archived': 'Campaign diarsipkan',
  'promo_activity.created': 'Aktivitas promosi dibuat',
  'promo_activity.updated': 'Aktivitas promosi diperbarui',
  'promo_activity.archived': 'Aktivitas promosi diarsipkan',
  'content_idea.created': 'Ide konten dibuat',
  'content_idea.updated': 'Ide konten diperbarui',
  'content_idea.archived': 'Ide konten diarsipkan',
  'content_schedule.created': 'Jadwal konten dibuat',
  'content_schedule.updated': 'Jadwal konten diperbarui',
  'content_schedule.archived': 'Jadwal konten diarsipkan',
};

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin_client_vendor: 'Admin Client & Vendor',
  admin_talent_sound: 'Admin Talent & Sound',
  admin_marketing: 'Admin Marketing',
  operator: 'Operator',
};

export function formatActivityAction(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function formatActorRole(role: string | null | undefined): string | null {
  if (!role) return null;
  return ROLE_LABELS[role] ?? role;
}

function ActivityRow({ item }: { item: ActivityHistoryItem }) {
  const rows = buildDiffRows(item.before, item.after, item.redactedFields);
  const [expanded, setExpanded] = useState(rows.length > 0 && rows.length <= 3);
  const roleLabel = formatActorRole(item.actorRole);

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="font-medium text-foreground">{formatActivityAction(item.action)}</span>
            <span className="text-muted-foreground">oleh</span>
            <span className="font-medium text-foreground">{item.actor?.fullName ?? 'Sistem'}</span>
            {roleLabel ? (
              <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
                {roleLabel}
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(item.at)}</p>
          {item.reason ? (
            <p className="mt-1.5 rounded-md bg-muted/50 px-2.5 py-1.5 text-xs text-foreground">
              <span className="font-medium text-muted-foreground">Alasan:</span> {item.reason}
            </p>
          ) : null}
          {item.redactedFields.length > 0 && !expanded ? (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <LockIcon className="size-3" aria-hidden="true" />
              Sebagian field sensitif disembunyikan sesuai hak akses
            </p>
          ) : null}
        </div>
        {rows.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => {
              setExpanded((prev) => !prev);
            }}
          >
            {expanded ? (
              <>
                Sembunyikan
                <ChevronUpIcon className="size-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Detail perubahan ({rows.length})
                <ChevronDownIcon className="size-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
        ) : null}
      </div>
      {expanded ? <DiffTable rows={rows} /> : null}
    </li>
  );
}

export function ActivityHistorySection({
  objectType,
  objectId,
  title = 'Riwayat aktivitas',
  description = 'Catatan perubahan lintas pengguna yang bersifat append-only.',
}: {
  objectType: ActivityObjectType;
  objectId: string;
  title?: string;
  description?: string;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery(activityHistoryQuery(objectType, objectId, page, 20));

  return (
    <Section title={title} description={description}>
      {query.isPending ? (
        <p className="text-sm text-muted-foreground">Memuat riwayat aktivitas…</p>
      ) : query.isError ? (
        <p className="text-sm text-muted-foreground">
          Riwayat aktivitas tidak tersedia untuk hak akses saat ini.
        </p>
      ) : query.data.items.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <HistoryIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>Belum ada riwayat aktivitas tercatat.</span>
        </div>
      ) : (
        <>
          <ol className="flex flex-col divide-y divide-border">
            {query.data.items.map((item) => (
              <ActivityRow key={item.id} item={item} />
            ))}
          </ol>
          {query.data.meta.totalPages > 1 ? (
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>
                Halaman {query.data.meta.page} dari {query.data.meta.totalPages} (
                {query.data.meta.total} aktivitas)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((current) => Math.max(1, current - 1));
                  }}
                >
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= query.data.meta.totalPages}
                  onClick={() => {
                    setPage((current) => current + 1);
                  }}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </Section>
  );
}
