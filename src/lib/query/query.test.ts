import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, ErrorCode } from '@/lib/api';

import { getQueryClient, makeQueryClient } from './client';
import { handleGlobalError } from './error-handler';
import { createQueryKeys } from './keys';
import { isClientError, isForbiddenError, shouldRetryQuery } from './retry';
import { onUnauthenticated } from './unauthenticated';

const apiError = (status: number, code: ErrorCode, requestId: string | null = null) =>
  new ApiError({ status, code, message: `pesan ${code}`, requestId });

describe('kebijakan retry', () => {
  it('mengulang kegagalan jaringan dan 5xx paling banyak dua kali', () => {
    const network = apiError(0, ErrorCode.NETWORK_ERROR);

    expect(shouldRetryQuery(0, network)).toBe(true);
    expect(shouldRetryQuery(1, apiError(500, ErrorCode.INTERNAL_ERROR))).toBe(true);
    expect(shouldRetryQuery(2, network)).toBe(false);
  });

  it('tidak mengulang 4xx atau error kode', () => {
    expect(shouldRetryQuery(0, apiError(404, ErrorCode.NOT_FOUND))).toBe(false);
    expect(shouldRetryQuery(0, new Error('bug'))).toBe(false);
    expect(isClientError(apiError(429, ErrorCode.RATE_LIMITED))).toBe(true);
    expect(isForbiddenError(apiError(403, ErrorCode.FORBIDDEN))).toBe(true);
  });
});

describe('handleGlobalError', () => {
  const spy = () => vi.spyOn(toast, 'error').mockReturnValue('id');

  it('menampilkan pesan dan ID permintaan', () => {
    const show = spy();

    handleGlobalError(apiError(404, ErrorCode.NOT_FOUND, 'r1'), undefined, 'kunci');

    expect(show).toHaveBeenCalledWith('pesan NOT_FOUND', {
      id: 'kunci',
      description: 'ID permintaan: r1',
    });
  });

  it('memakai satu toast untuk kegagalan yang menimpa banyak query', () => {
    const show = spy();

    handleGlobalError(apiError(0, ErrorCode.NETWORK_ERROR), undefined, 'kunci');

    expect(show).toHaveBeenCalledWith(expect.any(String), {
      id: 'api-error:NETWORK_ERROR',
      description: undefined,
    });
  });

  it('diam untuk pembatalan dan errorToast: false', () => {
    const show = spy();

    handleGlobalError(new DOMException('', 'AbortError'), undefined);
    handleGlobalError(apiError(500, ErrorCode.INTERNAL_ERROR), { errorToast: false });

    expect(show).not.toHaveBeenCalled();
  });

  it('melaporkan error yang bukan ApiError dengan pesan umum', () => {
    const show = spy();
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    handleGlobalError(new Error('bug'), undefined);

    expect(log).toHaveBeenCalled();
    expect(show).toHaveBeenCalledWith(expect.stringContaining('tidak terduga'), expect.anything());
  });

  it('menyerahkan UNAUTHENTICATED ke listener tanpa toast', () => {
    const show = spy();
    const listener = vi.fn();
    const stop = onUnauthenticated(listener);

    handleGlobalError(apiError(401, ErrorCode.UNAUTHENTICATED), undefined);
    handleGlobalError(apiError(401, ErrorCode.UNAUTHENTICATED), { authRedirect: false });
    stop();
    handleGlobalError(apiError(401, ErrorCode.UNAUTHENTICATED), undefined);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(show).toHaveBeenCalledTimes(2);
  });
});

describe('QueryClient', () => {
  const client = makeQueryClient();
  afterEach(() => {
    client.clear();
  });

  it('tidak menampilkan toast untuk 403 (ditangani error boundary)', async () => {
    const show = vi.spyOn(toast, 'error');

    await expect(
      client.query({
        queryKey: ['x'],
        queryFn: () => Promise.reject(apiError(403, ErrorCode.FORBIDDEN)),
      }),
    ).rejects.toThrow();

    expect(show).not.toHaveBeenCalled();
  });

  it('memakai satu instance per sesi di browser', () => {
    expect(getQueryClient()).toBe(getQueryClient());
  });

  it('membentuk hierarki query key', () => {
    const keys = createQueryKeys('clients');

    expect(keys.lists()).toEqual(['clients', 'list']);
    expect(keys.list({ page: 1 })).toEqual(['clients', 'list', { page: 1 }]);
    expect(keys.detail('1')).toEqual(['clients', 'detail', '1']);
    expect(keys.details()).toEqual(['clients', 'detail']);
  });
});
