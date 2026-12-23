import { describe, expect, it } from 'vitest';

import { urlBase64ToUint8Array } from './push';

describe('urlBase64ToUint8Array', () => {
  it('mengonversi string base64url VAPID menjadi byte array yang akurat', () => {
    // "Hello!" dalam base64url adalah "SGVsbG8h"
    const bytes = urlBase64ToUint8Array('SGVsbG8h');
    expect(Array.from(bytes)).toEqual([72, 101, 108, 108, 111, 33]);
  });

  it('menangani karakter - dan _ tanpa padding =', () => {
    // [0xfb, 0xff, 0xfe] -> base64url "-__-"
    const bytes = urlBase64ToUint8Array('-__-');
    expect(Array.from(bytes)).toEqual([0xfb, 0xff, 0xfe]);
  });
});
