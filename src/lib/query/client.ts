import { environmentManager, MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { handleGlobalError } from './error-handler';
import { shouldRetryQuery } from './retry';

/** Data dianggap segar 30 detik: navigasi bolak-balik tidak memicu request ulang. */
export const DEFAULT_STALE_TIME_MS = 30_000;

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        handleGlobalError(error, query.meta);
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
        // Tetap aktif: data ERP diubah banyak pengguna; staleTime mencegah request berlebih.
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: false,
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
