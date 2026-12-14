import { describe, expect, it } from 'vitest';

import { fromIsoDate, toDisplayDate, toIsoDate, typedToIsoDate } from './date-input';

describe('konversi tanggal input', () => {
  it('mengubah teks ketikan menjadi ISO dan sebaliknya', () => {
    expect(typedToIsoDate('1/2/2026')).toBe('2026-02-01');
    expect(toDisplayDate('2026-02-01')).toBe('01 / 02 / 2026');
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('menolak tanggal yang tidak ada atau format lain', () => {
    expect(typedToIsoDate('31/02/2026')).toBeUndefined();
    expect(typedToIsoDate('2026-02-01')).toBeUndefined();
    expect(fromIsoDate('2026-02-30')).toBeUndefined();
    expect(fromIsoDate('x')).toBeUndefined();
    expect(toDisplayDate('sebagian')).toBe('sebagian');
  });
});
