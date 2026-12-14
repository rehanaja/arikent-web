import { toast } from 'sonner';

import { ErrorCode, isAbortError, isApiError } from '@/lib/api';

import type { AppQueryMeta } from './meta';
import { emitUnauthenticated } from './unauthenticated';

const UNEXPECTED_MESSAGE = 'Terjadi kesalahan yang tidak terduga. Coba muat ulang halaman.';

/** Kode yang biasanya menimpa banyak query sekaligus: cukup satu toast. */
const SHARED_TOAST_CODES = new Set<string>([
  ErrorCode.NETWORK_ERROR,
  ErrorCode.INVALID_RESPONSE,
  ErrorCode.RATE_LIMITED,
  ErrorCode.UNAUTHENTICATED,
]);

/**
 * Handler error global untuk `QueryCache` dan `MutationCache`. Berjalan sekali per
 * query/mutation yang gagal (setelah semua retry habis):
 *
 * - `AbortError` (dibatalkan pemanggil) → diabaikan;
 * - `UNAUTHENTICATED` → `emitUnauthenticated()` (kecuali `meta.authRedirect === false`),
 *   tanpa toast bila ada listener;
 * - selain itu → toast berisi `message` dan `requestId` (kecuali `meta.errorToast === false`).
 *
 * `toastKey` (mis. `queryHash`) menjadi ID toast agar kegagalan berulang tidak menumpuk.
 */
export function handleGlobalError(
  error: unknown,
  meta: AppQueryMeta | undefined,
  toastKey?: string,
): void {
  if (isAbortError(error)) return;

  if (!isApiError(error)) {
    console.error(error);
    if (meta?.errorToast !== false) toast.error(UNEXPECTED_MESSAGE, { id: 'unexpected-error' });
    return;
  }

  if (error.code === ErrorCode.UNAUTHENTICATED && meta?.authRedirect !== false) {
    if (emitUnauthenticated()) return;
  }

  if (meta?.errorToast === false) return;

  toast.error(error.message, {
    id: SHARED_TOAST_CODES.has(error.code)
      ? `api-error:${error.code}`
      : (toastKey ?? error.requestId ?? undefined),
    description: error.requestId ? `ID permintaan: ${error.requestId}` : undefined,
  });
}
