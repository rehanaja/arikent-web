import { EMPTY_VALUE } from './money';

/** Zona waktu tampilan untuk semua tanggal dari API (yang dikirim dalam UTC). */
export const DISPLAY_TIME_ZONE = 'Asia/Jakarta';

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: DISPLAY_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: DISPLAY_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function toDate(value: string | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Tanggal bukan ISO 8601 yang valid: "${value}"`);
  }
  return date;
}

/**
 * Tanggal ISO 8601 (UTC) dari API → tanggal di Asia/Jakarta, mis.
 * `'2026-12-13T18:30:00.000Z'` → `14 Des 2026`. Kosong → `—`.
 */
export function formatDate(value: string | null | undefined): string {
  const date = toDate(value);
  return date ? dateFormat.format(date) : EMPTY_VALUE;
}

/**
 * Tanggal-waktu ISO 8601 (UTC) dari API → Asia/Jakarta (WIB), mis.
 * `'2026-12-14T03:11:29.105Z'` → `14 Des 2026, 10.11`. Kosong → `—`.
 */
export function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value);
  return date ? dateTimeFormat.format(date) : EMPTY_VALUE;
}
