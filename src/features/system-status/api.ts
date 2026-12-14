import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Health = ApiSchema<'HealthResponseDto'>;

export const HEALTH_REFETCH_MS = 30_000;
const TIMEOUT_MS = 10_000;

export const systemStatusKeys = createQueryKeys('system-status');

/** 503 dari `/api/health/ready` berisi hasil pemeriksaan, bukan `ErrorResponse`. */
function isUnhealthyReport(body: unknown, status: number): body is Health {
  return (
    status === 503 &&
    typeof body === 'object' &&
    body !== null &&
    'status' in body &&
    'details' in body
  );
}

const withTimeout = (signal: AbortSignal) =>
  AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);

// Status harus mencerminkan pemeriksaan terakhir: tanpa retry, dan kegagalan tampil di halaman.
const common = {
  refetchInterval: HEALTH_REFETCH_MS,
  staleTime: 0,
  retry: false,
  meta: { errorToast: false },
} as const;

export const liveQuery = queryOptions({
  ...common,
  queryKey: systemStatusKeys.list({ check: 'live' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/health', { signal: withTimeout(signal) })),
});

export const readyQuery = queryOptions({
  ...common,
  queryKey: systemStatusKeys.list({ check: 'ready' }),
  queryFn: ({ signal }) =>
    unwrap(api.GET('/api/health/ready', { signal: withTimeout(signal) }), {
      acceptError: isUnhealthyReport,
    }),
});
