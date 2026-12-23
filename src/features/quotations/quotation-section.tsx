'use client';

import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileTextIcon,
} from 'lucide-react';
import { useState } from 'react';

import { activityHistoryKeys } from '@/components/common/activity-history-section';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QuotationStatusBadge } from '@/features/packages/status';
import { useCan, useCapability } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';

import {
  acceptQuotation,
  approveQuotationDiscount,
  cancelQuotation,
  inquiryQuotationsQuery,
  type Quotation,
  quotationKeys,
  type QuotationVersion,
  sendQuotation,
} from './api';
import { QuotationBuilderDialog } from './quotation-dialog';

const invalidateAll = [quotationKeys.all, ['inquiries'], activityHistoryKeys.all];

const ITEM_TYPE_LABEL: Record<string, string> = {
  package: 'Paket',
  addon: 'Add-on',
  additional_service: 'Layanan Tambahan',
};

function VersionSummary({ version, showPrice }: { version: QuotationVersion; showPrice: boolean }) {
  const promoSnap: Record<string, unknown> | null = version.promotionSnapshot;
  const promoName = promoSnap && typeof promoSnap.name === 'string' ? promoSnap.name : null;

  return (
    <div className="space-y-2.5 text-sm">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Item</th>
              <th className="px-3 py-2 font-medium">Jenis</th>
              <th className="px-3 py-2 text-right font-medium">Qty</th>
              {showPrice ? (
                <>
                  <th className="px-3 py-2 text-right font-medium">Harga Satuan</th>
                  <th className="px-3 py-2 text-right font-medium">Subtotal</th>
                </>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {version.items.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2 font-medium text-foreground">{item.description}</td>
                <td className="px-3 py-2 text-muted-foreground">
                  {ITEM_TYPE_LABEL[item.itemType] ?? item.itemType}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{item.qty}</td>
                {showPrice ? (
                  <>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatRupiah(item.unitPrice)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatRupiah(item.lineTotal)}
                    </td>
                  </>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPrice ? (
        <div className="ml-auto max-w-sm space-y-1 text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(version.subtotal)}</span>
          </div>
          {version.promoDiscount && version.promoDiscount > 0 ? (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>Promosi{promoName ? ` (${promoName})` : ''}</span>
              <span className="tabular-nums">- {formatRupiah(version.promoDiscount)}</span>
            </div>
          ) : null}
          {version.manualDiscountAmount && version.manualDiscountAmount > 0 ? (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
              <span>
                Diskon manual
                {version.manualDiscountType === 'percentage' && version.manualDiscountValue
                  ? ` (${String(version.manualDiscountValue)}%)`
                  : ''}
              </span>
              <span className="tabular-nums">- {formatRupiah(version.manualDiscountAmount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-border pt-1.5 text-sm font-semibold text-foreground">
            <span>Total Penawaran</span>
            <span className="tabular-nums">{formatRupiah(version.grandTotal)}</span>
          </div>
        </div>
      ) : null}

      {version.sentAt ? (
        <p className="text-[11px] text-muted-foreground">
          Dikirim ke klien pada {formatDateTime(version.sentAt)} · Snapshot versi terkunci
        </p>
      ) : null}
    </div>
  );
}

function QuotationCard({
  quotation,
  inquiryId,
  canEdit,
  canApproveDiscount,
  showPrice,
}: {
  quotation: Quotation;
  inquiryId: string;
  canEdit: boolean;
  canApproveDiscount: boolean;
  showPrice: boolean;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const active = quotation.versions.find((v) => v.isActive) ?? quotation.versions[0];
  const pastVersions = quotation.versions.filter((v) => v.id !== active?.id);
  const isFinal = quotation.status === 'Accepted' || quotation.status === 'Cancelled';

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold">{quotation.code}</span>
            <QuotationStatusBadge status={quotation.status} />
            {active ? (
              <Badge variant="secondary" className="text-[11px]">
                v{active.versionNo}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Dibuat {formatDateTime(quotation.createdAt)}
            {quotation.validUntil ? ` · Berlaku s.d. ${quotation.validUntil}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {canApproveDiscount && quotation.status === 'Pending Discount Approval' ? (
            <>
              <FormDialog
                trigger={<ActionButton variant="default">Setujui diskon</ActionButton>}
                title={`Setujui diskon · ${quotation.code}`}
                description="Setelah disetujui, quotation kembali ke status Draft dan siap dikirim ke klien."
                fields={[
                  {
                    name: 'reason',
                    label: 'Catatan persetujuan (opsional)',
                    kind: 'textarea',
                    max: 500,
                  },
                ]}
                submitLabel="Setujui diskon"
                successMessage="Diskon disetujui"
                invalidate={invalidateAll}
                onSubmit={(values) =>
                  approveQuotationDiscount(quotation.id, {
                    approved: true,
                    ...(values.maybe('reason') ? { reason: values.maybe('reason') } : {}),
                  })
                }
              />
              <FormDialog
                trigger={<ActionButton>Tolak diskon</ActionButton>}
                title={`Tolak diskon · ${quotation.code}`}
                description="Admin harus membuat revisi dengan diskon yang disesuaikan sebelum mengirim."
                fields={[
                  {
                    name: 'reason',
                    label: 'Alasan penolakan',
                    kind: 'textarea',
                    required: true,
                    max: 500,
                  },
                ]}
                submitLabel="Tolak diskon"
                destructive
                successMessage="Diskon ditolak"
                invalidate={invalidateAll}
                onSubmit={(values) =>
                  approveQuotationDiscount(quotation.id, {
                    approved: false,
                    reason: values.text('reason'),
                  })
                }
              />
            </>
          ) : null}

          {canEdit &&
          quotation.status === 'Draft' &&
          active?.discountApprovalStatus !== 'Pending' &&
          active?.discountApprovalStatus !== 'Rejected' ? (
            <FormDialog
              trigger={<ActionButton variant="default">Kirim ke klien</ActionButton>}
              title={`Kirim quotation · ${quotation.code}`}
              description="Mengirim quotation akan mengunci snapshot harga dan komposisi versi ini secara permanen. Perubahan berikutnya harus melalui revisi baru."
              fields={[]}
              submitLabel="Kirim sekarang"
              successMessage="Quotation ditandai terkirim"
              invalidate={invalidateAll}
              onSubmit={() => sendQuotation(quotation.id)}
            />
          ) : null}

          {canEdit && quotation.status === 'Sent' ? (
            <FormDialog
              trigger={<ActionButton variant="default">Tandai disetujui klien</ActionButton>}
              title={`Konfirmasi persetujuan klien · ${quotation.code}`}
              description="Inquiry akan otomatis berstatus Menunggu DP. Booking resmi tetap baru bisa dibuat setelah DP diverifikasi Owner."
              fields={[]}
              submitLabel="Tandai disetujui"
              successMessage="Quotation disetujui klien"
              invalidate={invalidateAll}
              onSubmit={() => acceptQuotation(quotation.id)}
            />
          ) : null}

          {canEdit && showPrice && !isFinal ? (
            <QuotationBuilderDialog
              inquiryId={inquiryId}
              existingQuotation={quotation}
              trigger={<ActionButton>Buat revisi</ActionButton>}
            />
          ) : null}

          {canEdit && !isFinal ? (
            <FormDialog
              trigger={<ActionButton>Batalkan</ActionButton>}
              title={`Batalkan quotation · ${quotation.code}`}
              fields={[
                {
                  name: 'reason',
                  label: 'Alasan pembatalan',
                  kind: 'textarea',
                  required: true,
                  max: 500,
                },
              ]}
              submitLabel="Batalkan quotation"
              destructive
              successMessage="Quotation dibatalkan"
              invalidate={invalidateAll}
              onSubmit={(values) => cancelQuotation(quotation.id, values.text('reason'))}
            />
          ) : null}
        </div>
      </div>

      {quotation.hasNewerPackageVersion ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Katalog paket memiliki versi lebih baru daripada snapshot quotation ini. Penawaran tetap
            menggunakan harga & komposisi yang dikunci kecuali Anda membuat revisi baru.
          </span>
        </div>
      ) : null}

      {active?.discountApprovalStatus === 'Rejected' ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <strong>Diskon ditolak Owner:</strong> {active.discountDecisionNotes ?? '—'}. Buat revisi
          baru dengan diskon yang disesuaikan agar quotation dapat dikirim.
        </div>
      ) : null}

      {quotation.status === 'Accepted' ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          <CheckCircle2Icon className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Disetujui klien (v{active?.versionNo}). Snapshot komersial ini akan otomatis ditautkan
            saat konversi ke Booking setelah DP diverifikasi Owner.
          </span>
        </div>
      ) : null}

      {quotation.notes ? (
        <p className="text-xs text-muted-foreground">Catatan: {quotation.notes}</p>
      ) : null}

      {active ? <VersionSummary version={active} showPrice={showPrice} /> : null}

      {pastVersions.length > 0 ? (
        <div className="border-t border-border pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => {
              setShowHistory((prev) => !prev);
            }}
          >
            {showHistory ? (
              <>
                Sembunyikan riwayat versi ({pastVersions.length})
                <ChevronUpIcon className="size-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Lihat riwayat versi sebelumnya ({pastVersions.length})
                <ChevronDownIcon className="size-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
          {showHistory ? (
            <div className="mt-2 space-y-3">
              {pastVersions.map((ver) => (
                <div
                  key={ver.id}
                  className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3"
                >
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Versi v{ver.versionNo}</span>
                    <span>{formatDateTime(ver.createdAt)}</span>
                  </div>
                  <VersionSummary version={ver} showPrice={showPrice} />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function InquiryQuotations({
  inquiryId,
  inquiryStatus,
  archived,
  defaultPackageVersionId,
}: {
  inquiryId: string;
  inquiryStatus: string;
  archived: boolean;
  defaultPackageVersionId?: string;
}) {
  const canView = useCan('inquiry', 'V');
  const canEdit = useCan('inquiry', 'E');
  const canViewPrice = useCapability('booking:view_price');
  const canApproveAction = useCan('packages', 'A');
  const canApproveCap = useCapability('packages:approve_change');
  const canApproveDiscount = canApproveAction || canApproveCap;

  const query = useQuery({
    ...inquiryQuotationsQuery(inquiryId),
    enabled: canView,
  });

  if (!canView) return null;

  const openForCreate =
    !archived && ['Baru', 'Ditindaklanjuti', 'Menunggu DP'].includes(inquiryStatus);

  return (
    <Section
      title="Penawaran (Quotation)"
      description="Susun penawaran resmi berversi dari paket Published, add-on, promosi aktif, dan diskon sesuai kebijakan Owner."
      actions={
        canEdit && canViewPrice && openForCreate ? (
          <QuotationBuilderDialog
            inquiryId={inquiryId}
            defaultPackageVersionId={defaultPackageVersionId}
            trigger={<ActionButton variant="default">Buat quotation</ActionButton>}
          />
        ) : null
      }
    >
      <QueryState query={query}>
        {(items) =>
          items.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileTextIcon className="size-4 shrink-0" aria-hidden="true" />
              <span>Belum ada quotation untuk inquiry ini.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((quo) => (
                <QuotationCard
                  key={quo.id}
                  quotation={quo}
                  inquiryId={inquiryId}
                  canEdit={canEdit && !archived}
                  canApproveDiscount={canApproveDiscount}
                  showPrice={canViewPrice}
                />
              ))}
            </div>
          )
        }
      </QueryState>
    </Section>
  );
}
