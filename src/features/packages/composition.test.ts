import { describe, expect, it } from 'vitest';

import { formatComposition, parseComposition } from './composition';

describe('komposisi paket', () => {
  it('bolak-balik antara teks per baris dan objek', () => {
    const composition = parseComposition('MC: 1 orang\n\n  Durasi : 4 jam \nDokumentasi');

    expect(composition).toEqual({ MC: '1 orang', Durasi: '4 jam', Dokumentasi: 'ya' });
    expect(formatComposition(composition)).toBe('MC: 1 orang\nDurasi: 4 jam\nDokumentasi: ya');
  });

  it('mempertahankan tipe nilai yang tidak diubah', () => {
    const original = { MC: 1, Durasi: '4 jam', Sound: { watt: 5000 } };
    expect(parseComposition(formatComposition(original), original)).toEqual(original);
    expect(parseComposition('MC: 2', original)).toEqual({ MC: '2' });
  });
});
