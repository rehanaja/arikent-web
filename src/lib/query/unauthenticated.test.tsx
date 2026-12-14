import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { emitUnauthenticated, useOnUnauthenticated } from './unauthenticated';

describe('useOnUnauthenticated', () => {
  it('memanggil callback terbaru dan berhenti saat unmount', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ callback }) => {
        useOnUnauthenticated(callback);
      },
      { initialProps: { callback: first } },
    );

    rerender({ callback: second });
    expect(emitUnauthenticated()).toBe(true);
    unmount();

    expect(emitUnauthenticated()).toBe(false);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
