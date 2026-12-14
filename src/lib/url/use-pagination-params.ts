'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { type PaginationParams, parsePaginationParams, withPaginationParams } from './pagination';

/**
 * State pagination yang disimpan di URL. Komponen pemakainya harus berada di dalam
 * `<Suspense>` (syarat `useSearchParams` pada halaman statis).
 */
export function usePaginationParams() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = parsePaginationParams(searchParams);

  const setParams = useCallback(
    (next: PaginationParams) => {
      // History API disinkronkan Next dengan `useSearchParams` tanpa memuat ulang halaman.
      const query = withPaginationParams(window.location.search, next);
      // Halaman yang sama tidak menambah entri riwayat.
      if (query === window.location.search) return;
      window.history.pushState(null, '', `${pathname}${query}`);
    },
    [pathname],
  );

  return { ...params, setParams };
}
