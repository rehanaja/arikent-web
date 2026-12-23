import { describe, expect, it } from 'vitest';

import {
  formatClock,
  formatDate,
  formatDateTime,
  formatDayMonth,
  formatRupiah,
  formatRupiahCompact,
} from '.';

// Intl memakai spasi tak terputus di antara "Rp" dan angka.
const plain = (value: string) => value.replace(/\u00a0/g, ' ');

describe('formatRupiah', () => {
  it.each([
    [1500000, 'Rp 1.500.000'],
    ['1250.5', 'Rp 1.250,50'],
    ['90071992547409930', 'Rp 90.071.992.547.409.930'],
    [-0, 'Rp 0'],
    [null, '—'],
  ])('%s → %s', (value, expected) => {
    expect(plain(formatRupiah(value))).toBe(expected);
  });

  it.each([Number.NaN, '1.000,5', 'abc'])('menolak %s', (value) => {
    expect(() => formatRupiah(value)).toThrow(TypeError);
  });
});

describe('formatRupiahCompact', () => {
  it.each([
    [32_000_000, 'Rp 32 jt'],
    [22_500_000, 'Rp 22,5 jt'],
    [1_500_000_000, 'Rp 1,5 M'],
    [950_000, 'Rp 950 rb'],
    [500, 'Rp 500'],
  ])('%s → %s', (value, expected) => {
    expect(plain(formatRupiahCompact(value))).toBe(expected);
  });

  it('menolak angka tak hingga', () => {
    expect(() => formatRupiahCompact(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe('formatDate dan formatDateTime', () => {
  it('memakai zona Asia/Jakarta', () => {
    expect(formatDate('2026-12-13T18:30:00.000Z')).toBe('14 Des 2026');
    expect(formatDateTime('2026-12-14T03:11:29.105Z')).toBe('14 Des 2026, 10.11');
  });

  it('tidak menggeser tanggal kalender', () => {
    expect(formatDate('2026-12-14')).toBe('14 Des 2026');
  });

  it.each([null, undefined, ''])('menampilkan tanda kosong untuk %s', (value) => {
    expect(formatDate(value)).toBe('—');
    expect(formatDateTime(value)).toBe('—');
  });

  it.each(['2026-02-30', '14/12/2026', '2026-12-14T03:11'])('menolak %s', (value) => {
    expect(() => formatDate(value)).toThrow(TypeError);
  });
});

describe('formatDayMonth dan formatClock', () => {
  it('memakai zona Asia/Jakarta', () => {
    expect(formatDayMonth('2026-07-18T08:00:00.000Z')).toBe('18 Jul');
    expect(formatDayMonth('2026-12-21')).toBe('21 Des');
    expect(formatDayMonth(null)).toBe('—');
    expect(formatClock('2026-07-18T08:00:00.000Z')).toBe('15.00');
    expect(formatClock(null)).toBe('—');
  });

  it.each(['2026-02-30', '21/12/2026', '2026-12-21T08:00'])('menolak %s', (value) => {
    expect(() => formatDayMonth(value)).toThrow(TypeError);
  });
});
