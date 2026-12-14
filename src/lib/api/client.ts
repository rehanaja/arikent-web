import createClient, { type Middleware } from 'openapi-fetch';

import {
  errorFromResponse,
  invalidResponseError,
  isAbortError,
  isApiError,
  networkError,
} from './errors';
import type { paths } from './schema';

/**
 * Client arikent-api bertipe dari OpenAPI. Path ditulis lengkap sesuai kontrak,
 * mis. `api.GET('/api/v1/clients', { params: { query: { page, limit } } })`.
 *
 * Base URL kosong: request same-origin ke `/api/*` yang diteruskan proxy Next.js ke
 * arikent-api (lihat docs/configuration.md). Karena itu client ini untuk kode yang
 * berjalan di browser (Client Component, hook TanStack Query).
 */
export const api = createClient<paths>({
  baseUrl: '',
  credentials: 'include',
  headers: { Accept: 'application/json' },
});

/**
 * Respons 2xx yang berisi body tetapi bukan JSON ditolak sebelum di-parse, agar
 * `ApiError` tetap membawa status dan `X-Request-Id` dari respons tersebut.
 */
const requireJsonBody: Middleware = {
  onResponse({ response }) {
    if (!response.ok || response.status === 204) return undefined;
    if (response.headers.get('content-length') === '0') return undefined;
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('json')) {
      throw invalidResponseError(
        response,
        new Error(`Content-Type tidak didukung: ${contentType}`),
      );
    }
    return undefined;
  },
};

api.use(requireJsonBody);

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/**
 * Menunggu hasil `api.GET/POST/...` dan mengembalikan `data`, atau melempar `ApiError`:
 *
 * - respons bukan 2xx → kode dari `ErrorResponse`, atau `INVALID_RESPONSE` bila body
 *   bukan `ErrorResponse` (mis. proxy membalas 500 teks saat API mati);
 * - respons 2xx dengan body bukan JSON → `INVALID_RESPONSE`;
 * - request tidak sampai ke server → `NETWORK_ERROR` (status 0).
 *
 * Pembatalan (`AbortError`) diteruskan apa adanya.
 *
 * @example
 * const page = await unwrap(api.GET('/api/v1/clients', { params: { query: { page: 1 } } }));
 */
export async function unwrap<T>(request: Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request;
  } catch (error) {
    if (isAbortError(error) || isApiError(error)) throw error;
    // Body 2xx ber-Content-Type JSON tetapi rusak; selain itu kegagalan fetch.
    if (error instanceof SyntaxError) {
      throw invalidResponseError(new Response(null, { status: 200 }), error);
    }
    throw networkError(error);
  }

  const { response } = result;
  if (!response.ok) {
    throw errorFromResponse(response, result.error);
  }
  return result.data as T;
}
