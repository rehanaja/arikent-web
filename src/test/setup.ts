import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { toast } from 'sonner';
import { afterAll, afterEach, vi } from 'vitest';

import { server } from './server';

// Test ber-`@vitest-environment node` (mis. proxy) tidak punya DOM.
const inBrowser = typeof window !== 'undefined';

// Urutan penting: openapi-fetch menyimpan `Request` dan `fetch` saat client dibuat, jadi
// keduanya harus sudah diganti sebelum file test mengimpor `@/lib/api`.
const NativeRequest = globalThis.Request;
globalThis.Request = class extends NativeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    // Seperti browser: path relatif diselesaikan terhadap origin halaman.
    super(
      inBrowser && typeof input === 'string' && input.startsWith('/')
        ? new URL(input, window.location.origin)
        : input,
      init,
    );
  }
};
server.listen({ onUnhandledFrame: 'error' });

// API DOM yang dipakai Radix/next-themes tetapi tidak ada di jsdom.
if (inBrowser) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    // next-themes masih memanggil API lama ini.
    /* eslint-disable @typescript-eslint/no-deprecated */
    addListener: () => undefined,
    removeListener: () => undefined,
    /* eslint-enable @typescript-eslint/no-deprecated */
    dispatchEvent: () => false,
  });
  globalThis.ResizeObserver = class {
    observe = () => undefined;
    unobserve = () => undefined;
    disconnect = () => undefined;
  };
  Element.prototype.scrollIntoView = () => undefined;
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => undefined;
}

vi.mock('next/navigation', () => import('./next-navigation'));

afterEach(() => {
  cleanup();
  toast.dismiss();
  server.resetHandlers();
  if (inBrowser) {
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
  }
});

afterAll(() => {
  server.close();
});
