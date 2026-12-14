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

/** `/login?next=…` untuk kembali ke `from` setelah masuk. */
export function loginPath(from: string): string {
  const next = safeNextPath(from);
  return next === DEFAULT_AFTER_LOGIN ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
