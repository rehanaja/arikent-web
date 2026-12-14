import type { ErrorResponse, FieldError, ServerErrorCode } from './types';

type ClientErrorCode = 'NETWORK_ERROR' | 'INVALID_RESPONSE';

/**
 * Kode error yang dipakai klien untuk bercabang. Kode server sejajar dengan enum
 * `ErrorCode` arikent-api: setelah `pnpm api:types`, `satisfies` gagal bila backend
 * menambah, menghapus, atau mengganti kode. Dua kode terakhir hanya ada di klien.
 */
export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  BUSINESS_RULE_VIOLATION: 'BUSINESS_RULE_VIOLATION',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  /** Request tidak sampai ke server: offline, DNS, koneksi ditolak, atau timeout. */
  NETWORK_ERROR: 'NETWORK_ERROR',
  /** Ada respons, tetapi bukan JSON yang dikenali (mis. proxy 500 teks saat API mati). */
  INVALID_RESPONSE: 'INVALID_RESPONSE',
} as const satisfies { [K in ServerErrorCode | ClientErrorCode]: K };

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

const CLIENT_CODES: ReadonlySet<string> = new Set<ClientErrorCode>([
  ErrorCode.NETWORK_ERROR,
  ErrorCode.INVALID_RESPONSE,
]);

/** Kode server diturunkan dari `ErrorCode` agar tidak ada daftar kedua yang bisa tertinggal. */
const SERVER_CODES: ReadonlySet<string> = new Set(
  Object.values(ErrorCode).filter((code) => !CLIENT_CODES.has(code)),
);

const MESSAGES = {
  network: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.',
  timeout: 'Server terlalu lama merespons. Coba lagi beberapa saat lagi.',
  invalid: 'Server sedang tidak dapat melayani permintaan. Coba lagi beberapa saat lagi.',
} as const;

interface ApiErrorInit {
  status: number;
  code: ErrorCode;
  message: string;
  details?: ErrorResponse['details'];
  requestId?: string | null;
  timestamp?: string | null;
  path?: string | null;
  cause?: unknown;
}

/**
 * Error seragam untuk semua kegagalan pemanggilan API. Bercabanglah pada `code`,
 * bukan `message` (pesan boleh berubah).
 */
export class ApiError extends Error {
  /** Status HTTP; `0` bila request tidak sampai ke server. */
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: ErrorResponse['details'];
  /** Sama dengan header `X-Request-Id`; sertakan saat melapor masalah. */
  readonly requestId: string | null;
  readonly timestamp: string | null;
  readonly path: string | null;

  constructor(init: ApiErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? null;
    this.requestId = init.requestId ?? null;
    this.timestamp = init.timestamp ?? null;
    this.path = init.path ?? null;
  }

  /** Daftar error per field untuk `VALIDATION_FAILED`, selain itu array kosong. */
  get fieldErrors(): FieldError[] {
    return this.code === ErrorCode.VALIDATION_FAILED && Array.isArray(this.details)
      ? this.details.filter(isFieldError)
      : [];
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFieldError(value: unknown): value is FieldError {
  return isRecord(value) && typeof value.field === 'string' && isRecord(value.constraints);
}

/** Memeriksa apakah body berbentuk `ErrorResponse` arikent-api. */
export function isErrorResponse(value: unknown): value is ErrorResponse {
  return (
    isRecord(value) &&
    typeof value.statusCode === 'number' &&
    typeof value.code === 'string' &&
    SERVER_CODES.has(value.code) &&
    typeof value.message === 'string'
  );
}

/** Membuat `ApiError` dari respons gagal (status bukan 2xx) beserta body-nya. */
export function errorFromResponse(response: Response, body: unknown): ApiError {
  const headerRequestId = response.headers.get('x-request-id');
  if (isErrorResponse(body)) {
    return new ApiError({
      status: response.status,
      code: body.code,
      message: body.message,
      details: body.details,
      requestId: body.requestId ?? headerRequestId,
      timestamp: body.timestamp,
      path: body.path,
    });
  }
  // Bukan ErrorResponse yang dikenali (mis. kode baru dari backend sebelum `pnpm api:types`):
  // tetap ambil requestId dari body bila ada.
  const bodyRequestId =
    isRecord(body) && typeof body.requestId === 'string' ? body.requestId : null;
  return new ApiError({
    status: response.status,
    code: ErrorCode.INVALID_RESPONSE,
    message: MESSAGES.invalid,
    requestId: bodyRequestId ?? headerRequestId,
  });
}

/** `ApiError` untuk respons 2xx yang body-nya tidak bisa dibaca sebagai JSON. */
export function invalidResponseError(response: Response, cause: unknown): ApiError {
  return new ApiError({
    status: response.status,
    code: ErrorCode.INVALID_RESPONSE,
    message: MESSAGES.invalid,
    requestId: response.headers.get('x-request-id'),
    cause,
  });
}

/** `ApiError` untuk request yang tidak sampai ke server atau melewati batas waktu. */
export function networkError(cause: unknown): ApiError {
  return new ApiError({
    status: 0,
    code: ErrorCode.NETWORK_ERROR,
    message: isTimeoutError(cause) ? MESSAGES.timeout : MESSAGES.network,
    cause,
  });
}

/** Request yang dibatalkan (`AbortSignal`) tidak dibungkus agar TanStack Query mengenalinya. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** Batas waktu dari `AbortSignal.timeout()`. */
export function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'TimeoutError';
}

/**
 * Kegagalan `fetch` sendiri (offline, DNS, koneksi ditolak, CORS) selalu `TypeError`.
 * Error lain (bug kode, body yang tidak bisa diserialisasi) tidak dibungkus.
 */
export function isNetworkFailure(error: unknown): boolean {
  return error instanceof TypeError || isTimeoutError(error);
}
