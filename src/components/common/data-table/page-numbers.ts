export type PageItem = number | 'gap';

/**
 * Nomor halaman yang ditampilkan: pertama, terakhir, dan tetangga halaman aktif.
 * `gap` menggantikan minimal dua halaman; celah satu halaman ditulis nomornya.
 */
export function pageNumbers(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  // Di dekat ujung jendelanya dilebarkan agar jumlah tombol tetap tujuh.
  let start = Math.max(2, current - 1);
  let end = Math.min(total - 1, current + 1);
  if (current <= 4) [start, end] = [2, 5];
  if (current >= total - 3) [start, end] = [total - 4, total - 1];

  return [
    1,
    ...(start > 2 ? (['gap'] as const) : []),
    ...Array.from({ length: end - start + 1 }, (_, index) => start + index),
    ...(end < total - 1 ? (['gap'] as const) : []),
    total,
  ];
}
