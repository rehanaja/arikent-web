export const DEFAULT_AFTER_LOGIN = '/dashboard';

// Origin fiktif hanya untuk mengurai path; tidak pernah dipanggil.
const BASE = 'http://internal.invalid';

/**
 * Tujuan setelah masuk dari parameter `next`. Hanya path di aplikasi ini yang diterima;
 * URL absolut, `//host`, dan trik backslash/karakter kontrol jatuh ke beranda.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value?.startsWith('/')) return DEFAULT_AFTER_LOGIN;
  const url = new URL(value, BASE);
  const path = `${url.pathname}${url.search}${url.hash}`;
  const pathname = url.pathname.replace(/\/+$/, '');
  const unsafe =
    url.origin !== BASE ||
    path.startsWith('//') ||
    pathname === '/login' ||
    pathname === '/api' ||
    pathname.startsWith('/api/');
  return unsafe ? DEFAULT_AFTER_LOGIN : path;
}

/** Nilai `?sesi=` yang menandai sesi berakhir; halaman masuk menampilkan layar "Sesi Anda berakhir". */
export const SESSION_EXPIRED = 'berakhir';

/** `/login?next=…` untuk kembali ke `from` setelah masuk; `expired` menandai sesi yang berakhir. */
export function loginPath(from: string, options: { expired?: boolean } = {}): string {
  const next = safeNextPath(from);
  const params = new URLSearchParams();
  if (next !== DEFAULT_AFTER_LOGIN) params.set('next', next);
  if (options.expired) params.set('sesi', SESSION_EXPIRED);
  const query = params.toString();
  return query ? `/login?${query}` : '/login';
}
