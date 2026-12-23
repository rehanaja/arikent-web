import { describe, expect, it } from 'vitest';

import manifest from '@/app/manifest';

import { isIosDevice } from './pwa-provider';

describe('PWA manifest & helper', () => {
  it('menghasilkan manifest installable dengan ikon standar dan maskable', () => {
    const data = manifest();
    expect(data.name).toContain('Arikent ERP');
    expect(data.display).toBe('standalone');
    expect(data.start_url).toBe('/dashboard');
    expect(data.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/icons/icon-192.png', sizes: '192x192' }),
        expect.objectContaining({ src: '/icons/icon-512.png', sizes: '512x512' }),
        expect.objectContaining({
          src: '/icons/icon-maskable-512.png',
          sizes: '512x512',
          purpose: 'maskable',
        }),
      ]),
    );
  });

  it('mendeteksi perangkat iOS dari userAgent', () => {
    expect(isIosDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)')).toBe(true);
    expect(isIosDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe(false);
  });
});
