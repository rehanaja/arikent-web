import { ErrorCode, isApiError } from '@/lib/api';

/** Jumlah percobaan ulang maksimum untuk query (total 3 percobaan). */
export const MAX_QUERY_RETRIES = 2;

/** API menolak karena hak akses; ditampilkan sebagai halaman 403. */
export function isForbiddenError(error: unknown): boolean {
  return isApiError(error) && error.code === ErrorCode.FORBIDDEN;
}

/** Server menolak request (4xx): mengulang tanpa perubahan tidak akan berhasil. */
export function isClientError(error: unknown): boolean {
  return isApiError(error) && error.status >= 400 && error.status < 500;
}

/**
 * Error yang layak dicoba ulang: request tidak sampai ke server, timeout, atau server
 * membalas 5xx. Error 4xx (validasi, izin, tidak ditemukan, rate limit) tidak akan
 * berubah dengan mengulang, dan error non-`ApiError` adalah bug kode.
 */
export function isRetryableError(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return error.code === ErrorCode.NETWORK_ERROR || error.status >= 500;
}

/** Kebijakan `retry` untuk query. Mutation tidak di-retry (belum tentu idempoten). */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_QUERY_RETRIES && isRetryableError(error);
}
