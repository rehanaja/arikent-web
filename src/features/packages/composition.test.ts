import { describe, expect, it } from 'vitest';

import {
  formatComposition,
  matchesPackageTier,
  orderedCompositionItems,
  packageTierBadge,
  parseComposition,
} from './composition';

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

  it('mengurutkan rincian tampilan secara konsisten dan mengenali tier pricelist 2026', () => {
    expect(
      orderedCompositionItems({ Ketentuan: 'DP hangus', Tier: 'Gold', Personil: 'Saxophone' }).map(
        ([k]) => k,
      ),
    ).toEqual(['Tier', 'Personil', 'Ketentuan']);

    expect(packageTierBadge('GOLD-06-ACOUSTIC', { Tier: 'Gold' })).toEqual({
      label: 'Gold',
      tone: 'warning',
    });
    expect(packageTierBadge('PLAT-12-BIGBAND4', { Tier: 'Platinum' })).toEqual({
      label: 'Platinum',
      tone: 'info',
    });
    expect(packageTierBadge('PLAT-SOUND', { Tier: 'Platinum', Kategori: 'Sound System' })).toEqual({
      label: 'Platinum · Sound',
      tone: 'info',
    });
    expect(packageTierBadge('MC-BILINGUAL', { Tier: 'MC' })).toEqual({
      label: 'MC',
      tone: 'neutral',
    });

    expect(matchesPackageTier({ code: 'GOLD-SOUND', name: 'Gold · Sound System' }, 'gold')).toBe(
      true,
    );
    expect(matchesPackageTier({ code: 'GOLD-SOUND', name: 'Gold · Sound System' }, 'sound')).toBe(
      true,
    );
    expect(matchesPackageTier({ code: 'PLAT-SOUND', name: 'Platinum · Sound' }, 'platinum')).toBe(
      true,
    );
    expect(matchesPackageTier({ code: 'MC-UMUM', name: 'MC Wedding (Umum)' }, 'mc')).toBe(true);
    expect(matchesPackageTier({ code: 'MC-UMUM', name: 'MC Wedding (Umum)' }, 'platinum')).toBe(
      false,
    );
  });
});
