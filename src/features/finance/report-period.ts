import { formatDate, formatDayMonth, formatRupiah } from '@/lib/format';

import type { Transaction } from './api';

export type PeriodMode = 'harian' | 'mingguan' | 'bulanan' | 'khusus';

export interface PeriodOption {
  value: string;
  label: string;
  from: string;
  to: string;
}

const MONTH_YEAR = new Intl.DateTimeFormat('id-ID', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeekMonday(date: Date): Date {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - offset);
  return local;
}

/** Format rentang tanggal ringkas seperti di Figma (`1–31 Jul 2026`, `28 Nov–4 Des 2026`, `21 Des 2026`). */
export function formatPeriodRange(from?: string, to?: string): string {
  if (!from && !to) return 'Semua periode';
  if (from && !to) return `Mulai ${formatDate(from)}`;
  if (!from && to) return `Sampai ${formatDate(to)}`;
  if (!from || !to) return 'Semua periode';
  if (from === to) return formatDate(from);

  const [fy, fm, fd] = from.split('-');
  const [ty, tm, td] = to.split('-');
  if (fy && fm && fd && ty && tm && td && fy === ty && fm === tm) {
    const startDay = String(Number(fd));
    const endDay = String(Number(td));
    const monthYear = MONTH_YEAR.format(new Date(`${to}T00:00:00Z`));
    return `${startDay}–${endDay} ${monthYear}`;
  }
  if (fy && ty && fy === ty) {
    return `${formatDayMonth(from)}–${formatDate(to)}`;
  }
  return `${formatDate(from)} – ${formatDate(to)}`;
}

/** Rentang bawaan saat pengguna memilih mode Harian / Mingguan / Bulanan. */
export function defaultRangeForMode(
  mode: Exclude<PeriodMode, 'khusus'>,
  reference: Date = new Date(),
): { from: string; to: string } {
  if (mode === 'harian') {
    const iso = toIsoDate(reference);
    return { from: iso, to: iso };
  }
  if (mode === 'mingguan') {
    const monday = startOfWeekMonday(reference);
    const sunday = addDays(monday, 6);
    return { from: toIsoDate(monday), to: toIsoDate(sunday) };
  }
  const first = new Date(reference.getFullYear(), reference.getMonth(), 1);
  const last = new Date(reference.getFullYear(), reference.getMonth() + 1, 0);
  return { from: toIsoDate(first), to: toIsoDate(last) };
}

/** Pilihan dropdown "Rentang tanggal" untuk Harian, Mingguan, dan Bulanan. */
export function buildPeriodOptions(
  mode: Exclude<PeriodMode, 'khusus'>,
  reference: Date = new Date(),
): PeriodOption[] {
  if (mode === 'harian') {
    return Array.from({ length: 14 }, (_, index) => {
      const day = addDays(reference, -index);
      const iso = toIsoDate(day);
      return {
        value: `${iso}|${iso}`,
        label: formatPeriodRange(iso, iso),
        from: iso,
        to: iso,
      };
    });
  }
  if (mode === 'mingguan') {
    const currentMonday = startOfWeekMonday(reference);
    return Array.from({ length: 12 }, (_, index) => {
      const monday = addDays(currentMonday, -index * 7);
      const sunday = addDays(monday, 6);
      const from = toIsoDate(monday);
      const to = toIsoDate(sunday);
      return {
        value: `${from}|${to}`,
        label: formatPeriodRange(from, to),
        from,
        to,
      };
    });
  }
  const months = Array.from({ length: 12 }, (_, index) => {
    const first = new Date(reference.getFullYear(), reference.getMonth() - index, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const from = toIsoDate(first);
    const to = toIsoDate(last);
    return {
      value: `${from}|${to}`,
      label: formatPeriodRange(from, to),
      from,
      to,
    };
  });
  return [{ value: '__all__', label: 'Semua periode', from: '', to: '' }, ...months];
}

export const CATEGORY_GROUP_LABELS: Record<string, string> = {
  klien: 'DP & pelunasan',
  honor: 'Honor',
  vendor: 'Biaya vendor',
  operasional: 'Operasional lain',
};

export function groupLabel(group: string): string {
  return CATEGORY_GROUP_LABELS[group] ?? group;
}

export function unvalidatedMeta(status: string, count: number, amount: number): string {
  const base = `${String(count)} transaksi`;
  const amountPart = amount > 0 ? ` · ${formatRupiah(amount)}` : '';
  if (status === 'Dicatat') return `${base}${amountPart} · menunggu Owner`;
  if (status === 'Dibatalkan') return `${base}${amountPart} · tidak dihitung`;
  return `${base}${amountPart}`;
}

export function shortTransactionRef(id: string): string {
  const clean = id.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `TRX-${clean}`;
}

export function formatTransactionKind(row: Pick<Transaction, 'kind' | 'direction'>): string {
  switch (row.kind) {
    case 'DP':
      return 'Pemasukan · DP';
    case 'pelunasan':
      return 'Pemasukan · Pelunasan';
    case 'sebagian':
      return 'Pemasukan · Sebagian';
    case 'refund':
      return 'Refund';
    case 'honor':
      return 'Pengeluaran · Honor';
    case 'vendor':
      return 'Pengeluaran · Biaya vendor';
    case 'operasional':
      return row.direction === 'masuk' ? 'Pemasukan · Operasional' : 'Pengeluaran · Operasional';
  }
}

export function formatTransactionSource(
  row: Pick<Transaction, 'booking' | 'event' | 'payee' | 'vendor' | 'category' | 'note'>,
): string {
  if (row.event && row.payee) return `${row.event.title} · ${row.payee.name}`;
  if (row.event && row.vendor) return `${row.event.title} · ${row.vendor.name}`;
  if (row.booking && row.event) return `${row.booking.code} · ${row.event.title}`;
  if (row.booking) return row.booking.code;
  if (row.event) return row.event.title;
  if (row.payee) return row.payee.name;
  if (row.vendor) return row.vendor.name;
  return row.category?.name ?? row.note ?? '—';
}
