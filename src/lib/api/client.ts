import createClient, { type Middleware } from 'openapi-fetch';

import {
  errorFromResponse,
  invalidResponseError,
  isAbortError,
  isApiError,
  isNetworkFailure,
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
 *
 * Tidak ada timeout default; kirim `signal` (dari TanStack Query, atau
 * `AbortSignal.timeout(ms)`).
 */
export const api = createClient<paths>({
  baseUrl: '',
  credentials: 'include',
  headers: { Accept: 'application/json' },
});

/**
 * Memeriksa body respons 2xx yang akan di-parse sebagai JSON sebelum openapi-fetch
 * mem-parse-nya, agar body yang bukan JSON atau rusak menjadi `ApiError`
 * (`INVALID_RESPONSE`) yang tetap membawa status dan `X-Request-Id` respons aslinya.
 * Body kosong dibiarkan (hasilnya `data` undefined). Respons dengan `parseAs` selain
 * `json` (unduhan file) tidak diperiksa.
 */
const requireJsonBody: Middleware = {
  async onResponse({ request, response, options }) {
    if (!response.ok || options.parseAs !== 'json') return undefined;
    if (response.status === 204 || request.method === 'HEAD') return undefined;

    const text = await response.clone().text();
    if (text === '') return undefined;

    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    if (!contentType.includes('json')) {
      throw invalidResponseError(
        response,
        new Error(`Content-Type tidak didukung: ${contentType}`),
      );
    }
    try {
      JSON.parse(text);
    } catch (error) {
      throw invalidResponseError(response, error);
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
 * - respons 2xx dengan body bukan JSON atau JSON rusak → `INVALID_RESPONSE`;
 * - request tidak sampai ke server atau timeout → `NETWORK_ERROR` (status 0).
 *
 * Pembatalan (`AbortError`) dan error pemrograman (mis. body tidak bisa diserialisasi)
 * diteruskan apa adanya. Untuk respons 204, `data` adalah `undefined`.
 *
 * `acceptError` untuk endpoint yang body non-2xx-nya adalah hasil, bukan error (mis. 503
 * health check): bila mengembalikan `true`, body itu dikembalikan.
 *
 * @example
 * const page = await unwrap(api.GET('/api/v1/clients', { params: { query: { page: 1 } } }));
 */
export async function unwrap<T>(
  request: Promise<ApiResult<T>>,
  { acceptError }: { acceptError?: (body: unknown, status: number) => body is T } = {},
): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request;
  } catch (error) {
    if (isAbortError(error) || isApiError(error) || !isNetworkFailure(error)) throw error;
    throw networkError(error);
  }

  const { response } = result;
  if (!response.ok) {
    if (acceptError?.(result.error, response.status)) return result.error;
    throw errorFromResponse(response, result.error);
  }
  return result.data as T;
}
