/** Navigasi dengan muat ulang penuh. Modul terpisah agar bisa diganti di test. */
export function replaceLocation(url: string): void {
  window.location.replace(url);
}
