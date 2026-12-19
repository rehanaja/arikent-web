/** Bentuk string desimal yang diterima, mis. `1500000`, `-250000.50`. */
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Nominal bulat tanpa ",00"; nominal berdesimal selalu dua angka (Rp 1.250,50).
  trailingZeroDisplay: 'stripIfInteger',
  // Tanpa tanda minus untuk nol (mis. -0 atau -0,001 → Rp 0).
  signDisplay: 'negative',
});

/** Tanda untuk nilai kosong di tampilan. */
export const EMPTY_VALUE = '—';

/**
 * Memformat nominal uang menjadi Rupiah, mis. `1500000` → `Rp 1.500.000`,
 * `'1250.5'` → `Rp 1.250,50`.
 *
 * arikent-api mengirim uang sebagai `number` rupiah bulat (kolom `numeric(14,0)`, masih
 * di bawah `Number.MAX_SAFE_INTEGER`). String desimal juga diterima dan diformat langsung
 * dari string tanpa diubah ke `number`, sehingga tidak kehilangan presisi.
 *
 * `null`/`undefined` → `—`. Nilai yang bukan angka hingga atau bukan desimal dianggap
 * pelanggaran kontrak dan melempar `TypeError`.
 */
export function formatRupiah(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return EMPTY_VALUE;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError(`Nilai uang bukan angka yang valid: ${String(value)}`);
    }
    return rupiah.format(value);
  }
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new TypeError(`Nilai uang bukan desimal yang valid: "${value}"`);
  }
  // Intl.NumberFormat menerima string desimal dan memformatnya secara eksak.
  return rupiah.format(trimmed as Intl.StringNumericLiteral);
}

const rupiahCompact = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  notation: 'compact',
  maximumFractionDigits: 1,
  signDisplay: 'negative',
});

/** Nominal ringkas untuk kartu angka, mis. `32000000` → `Rp 32 jt`, `1500000000` → `Rp 1,5 M`. */
export function formatRupiahCompact(value: number): string {
  if (!Number.isFinite(value)) {
    throw new TypeError(`Nilai uang bukan angka yang valid: ${String(value)}`);
  }
  return rupiahCompact.format(value);
}
