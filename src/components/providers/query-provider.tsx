'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { ReactNode } from 'react';

import { getQueryClient } from '@/lib/query';

/**
 * TanStack Query untuk seluruh aplikasi. Devtools hanya tampil saat `next dev`;
 * di build production komponennya kosong (bawaan @tanstack/react-query-devtools).
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  // Bukan useState: getQueryClient() sudah singleton di browser, dan tetap aman bila
  // React membuang render pertama karena suspend.
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Kanan atas: kiri bawah dipakai indikator dev Next.js, kanan bawah dipakai toast. */}
      <ReactQueryDevtools buttonPosition="top-right" />
    </QueryClientProvider>
  );
}
