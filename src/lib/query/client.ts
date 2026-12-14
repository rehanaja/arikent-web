import { environmentManager, MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { handleGlobalError } from './error-handler';
import { isClientError, isForbiddenError, shouldRetryQuery } from './retry';

/** Data dianggap segar 30 detik: navigasi bolak-balik tidak memicu request ulang. */
export const DEFAULT_STALE_TIME_MS = 30_000;

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // Sudah ditampilkan sebagai halaman 403 lewat `throwOnError`.
        if (isForbiddenError(error)) return;
        // queryHash sebagai ID toast: kegagalan berulang query yang sama tidak menumpuk.
        handleGlobalError(error, query.meta, query.queryHash);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        handleGlobalError(error, mutation.meta);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
        retry: shouldRetryQuery,
        // 403 diteruskan ke error boundary, yang menampilkan halaman akses ditolak.
        throwOnError: isForbiddenError,
        // Aktif karena data ERP diubah banyak pengguna. Query yang gagal selalu dianggap
        // basi (staleTime tidak membatasinya), jadi yang gagal 4xx dikecualikan agar tidak
        // diminta ulang dan memunculkan toast setiap kembali ke tab.
        refetchOnWindowFocus: (query) => !isClientError(query.state.error),
      },
      mutations: {
        retry: false,
        // Default 'online' menjeda mutation saat offline lalu mengirimnya diam-diam ketika
        // koneksi kembali. 'always' membuatnya langsung gagal (NETWORK_ERROR).
        networkMode: 'always',
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Server: instance baru per request agar data antarpengguna tidak tercampur.
 * Browser: satu instance per sesi, tetap sama walau React men-suspend render pertama.
 */
export function getQueryClient(): QueryClient {
  if (environmentManager.isServer()) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
