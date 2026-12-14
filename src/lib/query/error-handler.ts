import { toast } from 'sonner';

import { ErrorCode, isApiError } from '@/lib/api';

import type { AppQueryMeta } from './meta';
import { emitUnauthenticated } from './unauthenticated';

const UNEXPECTED_MESSAGE = 'Terjadi kesalahan yang tidak terduga. Coba muat ulang halaman.';

/** Kode yang biasanya menimpa banyak query sekaligus: cukup satu toast. */
const SHARED_TOAST_CODES = new Set<string>([ErrorCode.NETWORK_ERROR, ErrorCode.INVALID_RESPONSE]);

/**
 * Handler error global untuk `QueryCache` dan `MutationCache`. Berjalan sekali per
 * query/mutation yang gagal (setelah semua retry habis):
 *
 * - `UNAUTHENTICATED` → `emitUnauthenticated()` (kecuali `meta.authRedirect === false`),
 *   tanpa toast;
 * - selain itu → toast berisi `message` dan `requestId` (kecuali `meta.errorToast === false`).
 */
export function handleGlobalError(error: unknown, meta: AppQueryMeta | undefined): void {
  if (!isApiError(error)) {
    console.error(error);
    if (meta?.errorToast !== false) toast.error(UNEXPECTED_MESSAGE, { id: 'unexpected-error' });
    return;
  }

  if (error.code === ErrorCode.UNAUTHENTICATED && meta?.authRedirect !== false) {
    emitUnauthenticated();
    return;
  }

  if (meta?.errorToast === false) return;

  toast.error(error.message, {
    id: SHARED_TOAST_CODES.has(error.code)
      ? `api-error:${error.code}`
      : (error.requestId ?? undefined),
    description: error.requestId ? `ID permintaan: ${error.requestId}` : undefined,
  });
}
