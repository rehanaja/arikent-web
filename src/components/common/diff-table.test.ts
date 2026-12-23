import { describe, expect, it } from 'vitest';

import { buildDiffRows, fieldLabel, formatDiffValue } from './diff-table';

describe('buildDiffRows', () => {
  it('merangkum field yang berubah dan melewati field yang sama', () => {
    const rows = buildDiffRows(
      { name: 'Gold 1', isPublic: false, notes: 'Sama' },
      { name: 'Gold 2', isPublic: true, notes: 'Sama' },
    );
    expect(rows).toEqual([
      { key: 'name', label: 'Nama', before: 'Gold 1', after: 'Gold 2', redacted: false },
      { key: 'isPublic', label: 'Tampil publik', before: 'Tidak', after: 'Ya', redacted: false },
    ]);
  });

  it('menyembunyikan handledById mentah ketika handledByName tersedia', () => {
    const rows = buildDiffRows(
      { handledById: 'uuid-1', handledByName: 'Admin A' },
      { handledById: 'uuid-2', handledByName: 'Admin B' },
    );
    expect(rows).toEqual([
      { key: 'handledByName', label: 'PIC', before: 'Admin A', after: 'Admin B', redacted: false },
    ]);
  });

  it('menambahkan baris teredaksi untuk field sensitif yang dibatasi backend', () => {
    const rows = buildDiffRows({ name: 'Paket A' }, { name: 'Paket B' }, [
      'publicPrice',
      'dpPolicyId',
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatchObject({
      key: 'redacted:publicPrice',
      label: 'Harga publik',
      redacted: true,
    });
    expect(rows[2]).toMatchObject({
      key: 'redacted:dpPolicyId',
      label: 'Kebijakan DP',
      redacted: true,
    });
  });

  it('memformat nilai kosong, angka, dan label fallback dengan benar', () => {
    expect(formatDiffValue(null)).toBe('—');
    expect(formatDiffValue(1500000)).toBe((1500000).toLocaleString('id-ID'));
    expect(fieldLabel('unknownField')).toBe('unknownField');
  });
});
