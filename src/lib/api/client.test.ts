import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { errorBody, healthy } from '@/test/handlers';
import { server } from '@/test/server';

import { api, unwrap } from './client';
import { type ApiError, ErrorCode, isApiError } from './errors';

const live = () => unwrap(api.GET('/api/health'));

async function failure(): Promise<ApiError> {
  const error: unknown = await live().then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!isApiError(error)) throw new Error('bukan ApiError');
  return error;
}

describe('unwrap', () => {
  it('mengembalikan data respons sukses', async () => {
    await expect(live()).resolves.toMatchObject({ status: 'ok', version: '1.0.0' });
  });

  it('meneruskan kode, pesan, dan requestId dari ErrorResponse', async () => {
    server.use(http.get('*/api/health', () => errorBody(403, 'FORBIDDEN', 'Tidak punya hak')));

    await expect(failure()).resolves.toMatchObject({
      status: 403,
      code: ErrorCode.FORBIDDEN,
      message: 'Tidak punya hak',
      requestId: 'req-test',
    });
  });

  it('memperlakukan body error yang tidak dikenal sebagai INVALID_RESPONSE', async () => {
    server.use(
      http.get(
        '*/api/health',
        () =>
          new HttpResponse('Internal Server Error', {
            status: 500,
            headers: { 'x-request-id': 'hdr-1' },
          }),
      ),
    );

    await expect(failure()).resolves.toMatchObject({
      code: ErrorCode.INVALID_RESPONSE,
      requestId: 'hdr-1',
    });
  });

  it.each([
    ['bukan JSON', 'text/html', '<html></html>'],
    ['JSON rusak', 'application/json', '{"a":'],
  ])('menolak respons sukses yang %s', async (_name, type, body) => {
    server.use(
      http.get('*/api/health', () => new HttpResponse(body, { headers: { 'content-type': type } })),
    );

    await expect(failure()).resolves.toMatchObject({ code: ErrorCode.INVALID_RESPONSE });
  });

  it('membungkus kegagalan jaringan menjadi NETWORK_ERROR', async () => {
    server.use(http.get('*/api/health', () => HttpResponse.error()));

    await expect(failure()).resolves.toMatchObject({ status: 0, code: ErrorCode.NETWORK_ERROR });
  });

  it('meneruskan pembatalan apa adanya', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      unwrap(api.GET('/api/health', { signal: controller.signal })),
    ).rejects.toHaveProperty('name', 'AbortError');
  });

  it('mengembalikan body non-2xx yang diterima acceptError', async () => {
    server.use(
      http.get('*/api/health/ready', () =>
        HttpResponse.json({ ...healthy, status: 'error' }, { status: 503 }),
      ),
    );
    const acceptError = (body: unknown, status: number): body is typeof healthy =>
      status === 503 && body !== null;

    await expect(unwrap(api.GET('/api/health/ready'), { acceptError })).resolves.toMatchObject({
      status: 'error',
    });
  });
});
