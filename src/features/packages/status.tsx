'use client';

import { StatusBadge, type StatusTone } from '@/components/common/status-badge';

export const PACKAGE_STATUS_OPTIONS = [
  { value: 'Published', label: 'Published' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Pending Approval', label: 'Menunggu Approval' },
  { value: 'Inactive', label: 'Nonaktif' },
  { value: 'Archived', label: 'Diarsipkan' },
] as const;

export const APPROVAL_STATUS_OPTIONS = [
  { value: 'Pending', label: 'Menunggu Review' },
  { value: 'Revision Required', label: 'Perlu Revisi' },
  { value: 'Approved', label: 'Disetujui' },
  { value: 'Rejected', label: 'Ditolak' },
  { value: 'Withdrawn', label: 'Ditarik' },
] as const;

export const ADDON_PRICING_UNIT_LABELS: Record<string, string> = {
  flat: 'Flat / Acara',
  per_hour: 'Per Jam',
  per_person: 'Per Orang',
  per_unit: 'Per Unit',
};

export const ADDON_SCOPE_LABELS: Record<string, string> = {
  global: 'Semua Paket',
  package_specific: 'Paket Tertentu',
};

export const APPROVAL_TARGET_LABELS: Record<string, string> = {
  package_publish: 'Publikasi Paket Baru',
  package_version: 'Perubahan Harga / Komposisi Paket',
  package_status: 'Perubahan Status Paket',
  addon_publish: 'Publikasi Add-on Baru',
  addon_price: 'Perubahan Harga Add-on',
  promotion: 'Persetujuan Promosi Komersial',
};

export const PROMOTION_STATUS_OPTIONS = [
  { value: 'Active', label: 'Aktif' },
  { value: 'Scheduled', label: 'Terjadwal' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Pending Approval', label: 'Menunggu Approval' },
  { value: 'Paused', label: 'Dijeda' },
  { value: 'Expired', label: 'Berakhir' },
  { value: 'Archived', label: 'Diarsipkan' },
] as const;

export const QUOTATION_STATUS_OPTIONS = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Pending Discount Approval', label: 'Menunggu Approval Diskon' },
  { value: 'Sent', label: 'Terkirim' },
  { value: 'Accepted', label: 'Disetujui Klien' },
  { value: 'Rejected', label: 'Ditolak' },
  { value: 'Expired', label: 'Kedaluwarsa' },
  { value: 'Cancelled', label: 'Dibatalkan' },
] as const;

const PACKAGE_TONE: Record<string, { tone: StatusTone; label: string }> = {
  Draft: { tone: 'neutral', label: 'Draft' },
  'Pending Approval': { tone: 'warning', label: 'Menunggu Approval' },
  Published: { tone: 'success', label: 'Published' },
  Inactive: { tone: 'info', label: 'Nonaktif' },
  Archived: { tone: 'neutral', label: 'Diarsipkan' },
};

const APPROVAL_TONE: Record<string, { tone: StatusTone; label: string }> = {
  Pending: { tone: 'warning', label: 'Menunggu Review' },
  'Revision Required': { tone: 'info', label: 'Perlu Revisi' },
  Approved: { tone: 'success', label: 'Disetujui' },
  Rejected: { tone: 'error', label: 'Ditolak' },
  Withdrawn: { tone: 'neutral', label: 'Ditarik' },
};

const PROMOTION_TONE: Record<string, { tone: StatusTone; label: string }> = {
  Draft: { tone: 'neutral', label: 'Draft' },
  'Pending Approval': { tone: 'warning', label: 'Menunggu Approval' },
  Scheduled: { tone: 'info', label: 'Terjadwal' },
  Active: { tone: 'success', label: 'Aktif' },
  Paused: { tone: 'warning', label: 'Dijeda' },
  Expired: { tone: 'neutral', label: 'Berakhir' },
  Archived: { tone: 'neutral', label: 'Diarsipkan' },
};

const QUOTATION_TONE: Record<string, { tone: StatusTone; label: string }> = {
  Draft: { tone: 'neutral', label: 'Draft' },
  'Pending Discount Approval': { tone: 'warning', label: 'Menunggu Approval Diskon' },
  Sent: { tone: 'info', label: 'Terkirim' },
  Accepted: { tone: 'success', label: 'Disetujui Klien' },
  Rejected: { tone: 'error', label: 'Ditolak' },
  Expired: { tone: 'neutral', label: 'Kedaluwarsa' },
  Cancelled: { tone: 'error', label: 'Dibatalkan' },
};

export function promotionStatusMeta(status: string): { tone: StatusTone; label: string } {
  return PROMOTION_TONE[status] ?? { tone: 'neutral', label: status };
}

export function quotationStatusMeta(status: string): { tone: StatusTone; label: string } {
  return QUOTATION_TONE[status] ?? { tone: 'neutral', label: status };
}

export function packageStatusMeta(status: string): { tone: StatusTone; label: string } {
  return PACKAGE_TONE[status] ?? { tone: 'neutral', label: status };
}

export function approvalStatusMeta(status: string): { tone: StatusTone; label: string } {
  return APPROVAL_TONE[status] ?? { tone: 'neutral', label: status };
}

export function PackageStatusBadge({ status }: { status: string }) {
  const meta = packageStatusMeta(status);
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}

export function ApprovalStatusBadge({ status }: { status: string }) {
  const meta = approvalStatusMeta(status);
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}

export function PromotionStatusBadge({ status }: { status: string }) {
  const meta = promotionStatusMeta(status);
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}

export function QuotationStatusBadge({ status }: { status: string }) {
  const meta = quotationStatusMeta(status);
  return <StatusBadge tone={meta.tone} label={meta.label} />;
}
