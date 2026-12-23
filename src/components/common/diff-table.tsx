'use client';

import { LockIcon } from 'lucide-react';

export interface DiffRow {
  key: string;
  label: string;
  before: string;
  after: string;
  redacted: boolean;
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  code: 'Kode',
  status: 'Status',
  handledByName: 'PIC',
  handledById: 'PIC',
  clientType: 'Tipe klien',
  waNumber: 'WhatsApp',
  waNumberNorm: 'WhatsApp',
  email: 'Email',
  address: 'Alamat',
  notes: 'Catatan',
  note: 'Catatan',
  category: 'Kategori',
  contactName: 'Kontak',
  contactPhone: 'Telepon kontak',
  requestedDate: 'Tanggal acara',
  requestedLocation: 'Lokasi acara',
  closeReason: 'Alasan tutup',
  reason: 'Alasan',
  impact: 'Dampak',
  cancelImpact: 'Dampak pembatalan',
  isPublic: 'Tampil publik',
  publicPrice: 'Harga publik',
  unitPrice: 'Harga satuan',
  pricingUnit: 'Satuan harga',
  scope: 'Cakupan paket',
  targetStatus: 'Status tujuan',
  composition: 'Komposisi layanan',
  marketingHighlights: 'Highlight keunggulan',
  promoNotes: 'Catatan promo',
  price: 'Harga',
  totalPrice: 'Total harga',
  versionNo: 'Nomor versi',
  dpPolicyId: 'Kebijakan DP',
  dpPolicy: 'Kebijakan DP',
  settlementPolicyId: 'Kebijakan pelunasan',
  settlementPolicy: 'Kebijakan pelunasan',
  amount: 'Nominal',
  paidOn: 'Tanggal bayar',
  paymentMethodId: 'Metode pembayaran',
  subtotal: 'Subtotal',
  discount: 'Diskon',
  total: 'Total',
  dueDate: 'Jatuh tempo',
  startsAt: 'Waktu mulai',
  endsAt: 'Waktu selesai',
  timezone: 'Zona waktu',
  location: 'Lokasi',
  loadingAt: 'Waktu loading',
  technicalRundown: 'Rundown teknis',
  musicFormat: 'Format musik',
  technicalNeeds: 'Kebutuhan teknis',
  operatorsNeeded: 'Kebutuhan operator',
  talentCrewNeeded: 'Kebutuhan talent & crew',
  teardownDoneAt: 'Selesai bongkar',
  objective: 'Tujuan',
  startDate: 'Tanggal mulai',
  endDate: 'Tanggal selesai',
  plannedDate: 'Tanggal rencana',
  title: 'Judul',
  description: 'Deskripsi',
  materialUrl: 'Tautan materi',
  packageIds: 'Paket tertaut',
  packageVersionId: 'Versi paket',
  proofFileId: 'Bukti transaksi',
  fileId: 'Berkas',
  itemId: 'Butir checklist',
  done: 'Selesai',
  cancelledEvents: 'Acara dibatalkan',
};

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

export function formatDiffValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  if (typeof value === 'boolean') {
    return value ? 'Ya' : 'Tidak';
  }
  if (typeof value === 'number') {
    return value.toLocaleString('id-ID');
  }
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? '—' : value.map((item) => formatDiffValue(item)).join(', ');
  }
  try {
    return JSON.stringify(value);
  } catch {
    return '—';
  }
}

export function buildDiffRows(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
  redactedFields: readonly string[] = [],
): DiffRow[] {
  const beforeObj = before ?? {};
  const afterObj = after ?? {};
  const keys = [...new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)])];
  // Jika nama PIC tersedia, sembunyikan UUID mentah agar tabel tetap mudah dibaca.
  const hasHandlerName = keys.includes('handledByName');

  const rows: DiffRow[] = [];
  for (const key of keys) {
    if (key === 'handledById' && hasHandlerName) continue;
    const prevVal = beforeObj[key];
    const nextVal = afterObj[key];
    if (JSON.stringify(prevVal) === JSON.stringify(nextVal)) continue;
    rows.push({
      key,
      label: fieldLabel(key),
      before: formatDiffValue(prevVal),
      after: formatDiffValue(nextVal),
      redacted: false,
    });
  }

  for (const key of redactedFields) {
    rows.push({
      key: `redacted:${key}`,
      label: fieldLabel(key),
      before: '',
      after: '',
      redacted: true,
    });
  }

  return rows;
}

export function DiffTable({ rows }: { rows: readonly DiffRow[] }) {
  if (rows.length === 0) return null;

  return (
    <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-background/60">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-muted-foreground">
            <th className="px-3 py-1.5 font-medium">Field</th>
            <th className="px-3 py-1.5 font-medium">Sebelum</th>
            <th className="px-3 py-1.5 font-medium">Sesudah</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map((row) => (
            <tr key={row.key}>
              <td className="px-3 py-1.5 font-medium whitespace-nowrap text-foreground">
                {row.label}
              </td>
              {row.redacted ? (
                <td colSpan={2} className="px-3 py-1.5 text-muted-foreground">
                  <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[11px]">
                    <LockIcon className="size-3 shrink-0" aria-hidden="true" />
                    Disembunyikan sesuai hak akses
                  </span>
                </td>
              ) : (
                <>
                  <td className="max-w-[260px] px-3 py-1.5 break-words text-muted-foreground">
                    {row.before}
                  </td>
                  <td className="max-w-[260px] px-3 py-1.5 break-words text-foreground">
                    {row.after}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
