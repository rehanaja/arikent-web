import { EMPTY_VALUE } from './money';

/** Zona waktu tampilan untuk semua waktu dari API (yang dikirim dalam UTC). */
export const DISPLAY_TIME_ZONE = 'Asia/Jakarta';

/** Tanggal kalender tanpa waktu, mis. `2026-12-14` (kolom `date` di API). */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Tanggal-waktu ISO 8601 dengan zona eksplisit (`Z` atau `±hh:mm`). */
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/i;

const DATE_OPTIONS = { day: 'numeric', month: 'short', year: 'numeric' } as const;

const zonedDate = new Intl.DateTimeFormat('id-ID', {
  ...DATE_OPTIONS,
  timeZone: DISPLAY_TIME_ZONE,
});
// Tanggal kalender diformat di UTC agar tidak bergeser oleh zona waktu.
const calendarDate = new Intl.DateTimeFormat('id-ID', { ...DATE_OPTIONS, timeZone: 'UTC' });

const zonedDateTime = new Intl.DateTimeFormat('id-ID', {
  ...DATE_OPTIONS,
  timeZone: DISPLAY_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function parse(value: string, pattern: RegExp): Date {
  const date = new Date(value);
  if (!pattern.test(value) || Number.isNaN(date.getTime())) {
    throw new TypeError(`Tanggal bukan ISO 8601 yang valid: "${value}"`);
  }
  return date;
}

/**
 * Tanggal untuk tampilan, mis. `'2026-12-13T18:30:00.000Z'` → `14 Des 2026` (Asia/Jakarta).
 * Tanggal kalender (`'2026-12-14'`) ditampilkan apa adanya: `14 Des 2026`.
 * `null`/`undefined`/kosong → `—`.
 */
export function formatDate(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  if (DATE_ONLY.test(value)) {
    const date = parse(value, DATE_ONLY);
    // `new Date('2026-02-30')` bergeser ke 2 Maret; tolak tanggal yang tidak ada.
    if (date.toISOString().slice(0, 10) !== value) {
      throw new TypeError(`Tanggal bukan ISO 8601 yang valid: "${value}"`);
    }
    return calendarDate.format(date);
  }
  return zonedDate.format(parse(value, DATE_TIME));
}

/**
 * Tanggal-waktu ISO 8601 → Asia/Jakarta (WIB), mis.
 * `'2026-12-14T03:11:29.105Z'` → `14 Des 2026, 10.11`. Wajib ada zona (`Z` atau offset)
 * agar hasil server dan browser sama. `null`/`undefined`/kosong → `—`.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  return zonedDateTime.format(parse(value, DATE_TIME));
}

const dayMonth = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: DISPLAY_TIME_ZONE,
});
const calendarDayMonth = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const clock = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: DISPLAY_TIME_ZONE,
});

/** Tanggal tanpa tahun untuk daftar ringkas, mis. `'2026-07-18T08:00:00.000Z'` atau `'2026-07-18'` → `18 Jul`. */
export function formatDayMonth(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  if (DATE_ONLY.test(value)) {
    const date = parse(value, DATE_ONLY);
    if (date.toISOString().slice(0, 10) !== value) {
      throw new TypeError(`Tanggal bukan ISO 8601 yang valid: "${value}"`);
    }
    return calendarDayMonth.format(date);
  }
  return dayMonth.format(parse(value, DATE_TIME));
}

/** Jam Asia/Jakarta, mis. `'2026-07-18T08:00:00.000Z'` → `15.00`. */
export function formatClock(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return EMPTY_VALUE;
  return clock.format(parse(value, DATE_TIME));
}
