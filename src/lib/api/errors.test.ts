import { describe, expect, it } from 'vitest';

import { ApiError, ErrorCode, errorFromResponse, networkError } from './errors';

describe('ApiError.fieldErrors', () => {
  const details = [{ field: 'name', constraints: { isDefined: 'wajib' } }, { bukan: 'field' }];
  const base = { status: 400, message: 'x', details: details as never };

  it('hanya untuk VALIDATION_FAILED dan hanya entri yang berbentuk benar', () => {
    expect(new ApiError({ ...base, code: ErrorCode.VALIDATION_FAILED }).fieldErrors).toEqual([
      details[0],
    ]);
    expect(new ApiError({ ...base, code: ErrorCode.CONFLICT }).fieldErrors).toEqual([]);
  });
});

describe('pembuat ApiError', () => {
  it('mengambil requestId dari body yang kodenya belum dikenal', () => {
    const error = errorFromResponse(new Response(null, { status: 418 }), {
      statusCode: 418,
      code: 'KODE_BARU',
      message: 'x',
      requestId: 'body-1',
    });

    expect(error).toMatchObject({ code: ErrorCode.INVALID_RESPONSE, requestId: 'body-1' });
  });

  it('membedakan pesan timeout dari koneksi gagal', () => {
    const timeout = networkError(new DOMException('', 'TimeoutError'));

    expect(timeout.message).toContain('terlalu lama');
    expect(networkError(new TypeError()).message).toContain('Tidak dapat terhubung');
  });
});
