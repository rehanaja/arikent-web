import { renderHook } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { ApiError, ErrorCode } from '@/lib/api';

import {
  applyServerErrors,
  type ApplyServerErrorsOptions,
  toFormPath,
} from './apply-server-errors';

interface Values {
  phone: string;
  hidden: string;
}

const error = (code: ErrorCode, details: unknown) =>
  new ApiError({ status: 400, code, message: 'Gagal', details: details as never, requestId: 'r1' });

function apply(failure: unknown, options?: ApplyServerErrorsOptions<Values>) {
  const { result } = renderHook(() => {
    const form = useForm<Values>({ defaultValues: { phone: '', hidden: '' } });
    // Hanya `phone` yang punya input terpasang.
    form.register('phone');
    return form;
  });
  const setError = vi.spyOn(result.current, 'setError');
  applyServerErrors(result.current, failure, options);
  return setError.mock.calls.map(([name, value]) => [name, value.message]);
}

describe('applyServerErrors', () => {
  it('mengubah path array server ke format form', () => {
    expect(toFormPath('items[0].qty')).toBe('items.0.qty');
  });

  it('menaruh pesan pada field, memakai fieldMap', () => {
    const calls = apply(
      error(ErrorCode.VALIDATION_FAILED, [{ field: 'waNumber', constraints: { a: 'X', b: 'Y' } }]),
      { fieldMap: { waNumber: 'phone' } },
    );

    expect(calls).toEqual([['phone', 'X. Y']]);
  });

  it('memindahkan field tanpa input (termasuk nama prototipe) ke error root', () => {
    const calls = apply(
      error(ErrorCode.VALIDATION_FAILED, [
        { field: 'hidden', constraints: { a: 'X' } },
        { field: 'constructor', constraints: { a: 'Y' } },
      ]),
    );

    expect(calls).toEqual([['root.server', 'Gagal\nhidden: X\nconstructor: Y\nID permintaan: r1']]);
  });

  it('menandai field konflik yang dikenal', () => {
    expect(apply(error(ErrorCode.CONFLICT, { fields: ['phone', 5] }))).toEqual([
      ['phone', 'Sudah digunakan'],
    ]);
    expect(apply(error(ErrorCode.CONFLICT, null))).toEqual([
      ['root.server', 'Gagal\nID permintaan: r1'],
    ]);
  });

  it('bisa menyembunyikan ID permintaan', () => {
    expect(apply(error(ErrorCode.CONFLICT, null), { hideRequestId: true })).toEqual([
      ['root.server', 'Gagal'],
    ]);
  });

  it('memberi pesan umum untuk error yang bukan dari API', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(apply(new Error('bug'))).toEqual([
      ['root.server', expect.stringContaining('tidak terduga')],
    ]);
  });
});
