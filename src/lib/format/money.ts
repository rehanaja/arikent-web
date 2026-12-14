/** Bentuk string `Decimal` dari arikent-api, mis. `1500000`, `-250000.50`. */
const DECIMAL_PATTERN = /^-?\d+(\.\d+)?$/;

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Nominal bulat tanpa ",00"; nominal berdesimal selalu dua angka (Rp 1.250,50).
  trailingZeroDisplay: 'stripIfInteger',
});

/** Tanda untuk nilai kosong di tampilan. */
export const EMPTY_VALUE = '—';

/**
 * Memformat nominal uang dari string `Decimal` API menjadi Rupiah, mis.
 * `'1500000'` → `Rp 1.500.000`, `'1250.5'` → `Rp 1.250,50`.
 *
 * Nilai diformat langsung dari string tanpa diubah ke `number`, sehingga nominal besar
 * (di atas `Number.MAX_SAFE_INTEGER`) tidak kehilangan presisi.
 * `null`/`undefined` → `—`. String yang bukan desimal dianggap pelanggaran kontrak
 * dan melempar `TypeError`.
 */
export function formatRupiah(value: string | null | undefined): string {
  if (value === null || value === undefined) return EMPTY_VALUE;
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new TypeError(`Nilai uang bukan desimal yang valid: "${value}"`);
  }
  // Intl.NumberFormat menerima string desimal dan memformatnya secara eksak.
  return rupiah.format(trimmed as Intl.StringNumericLiteral);
}
