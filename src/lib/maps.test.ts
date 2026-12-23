import { describe, expect, it } from 'vitest';

import { buildGoogleMapsNavigationUrl, isValidGoogleMapsUrl } from './maps';

describe('Google Maps navigation helpers', () => {
  it('memvalidasi tautan HTTPS Google Maps dan menolak skema/domain asing', () => {
    expect(isValidGoogleMapsUrl('https://maps.app.goo.gl/abc123')).toBe(true);
    expect(isValidGoogleMapsUrl('https://www.google.com/maps/place/Gedung+Sate')).toBe(true);
    expect(isValidGoogleMapsUrl('https://goo.gl/maps/xyz')).toBe(true);
    expect(isValidGoogleMapsUrl('http://maps.app.goo.gl/abc123')).toBe(false);
    expect(isValidGoogleMapsUrl('javascript:alert(1)')).toBe(false);
    expect(isValidGoogleMapsUrl('https://evil.example.com/maps')).toBe(false);
  });

  it('memprioritaskan tautan peta terverifikasi lalu fallback ke alamat teks', () => {
    expect(
      buildGoogleMapsNavigationUrl('https://maps.app.goo.gl/venue1', 'Gedung Sate Bandung'),
    ).toEqual({
      href: 'https://maps.app.goo.gl/venue1',
      source: 'verified_link',
    });

    expect(buildGoogleMapsNavigationUrl(null, 'Gedung Sate, Bandung')).toEqual({
      href: 'https://www.google.com/maps/dir/?api=1&destination=Gedung%20Sate%2C%20Bandung&travelmode=driving',
      source: 'address_text',
    });

    expect(buildGoogleMapsNavigationUrl('https://evil.example/x', 'Bandung')).toEqual({
      href: 'https://www.google.com/maps/dir/?api=1&destination=Bandung&travelmode=driving',
      source: 'address_text',
    });

    expect(buildGoogleMapsNavigationUrl(null, '   ')).toBeNull();
  });
});
