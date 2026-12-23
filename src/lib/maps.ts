const DIRECT_MAPS_HOSTS = new Set(['maps.app.goo.gl', 'maps.google.com', 'maps.google.co.id']);
const PATH_MAPS_HOSTS = new Set([
  'goo.gl',
  'google.com',
  'www.google.com',
  'google.co.id',
  'www.google.co.id',
]);

/** Validasi ketat agar tautan navigasi hanya mengarah ke Google Maps via HTTPS. */
export function isValidGoogleMapsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (DIRECT_MAPS_HOSTS.has(host)) {
    return true;
  }
  if (PATH_MAPS_HOSTS.has(host)) {
    return parsed.pathname === '/maps' || parsed.pathname.startsWith('/maps/');
  }
  return false;
}

export interface NavigationTarget {
  href: string;
  source: 'verified_link' | 'address_text';
}

/**
 * Bangun tautan navigasi Google Maps untuk fitur "Arahkan Saya":
 * 1) Prioritaskan `locationMapUrl` (tautan Share Location terverifikasi),
 * 2) Fallback ke rute berkendara (`travelmode=driving`) dari teks `location`.
 */
export function buildGoogleMapsNavigationUrl(
  locationMapUrl: string | null | undefined,
  location: string | null | undefined,
): NavigationTarget | null {
  if (locationMapUrl && isValidGoogleMapsUrl(locationMapUrl)) {
    return { href: locationMapUrl.trim(), source: 'verified_link' };
  }
  const address = location?.trim();
  if (address) {
    return {
      href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&travelmode=driving`,
      source: 'address_text',
    };
  }
  return null;
}
