'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

/**
 * Filter daftar yang disimpan di URL. Mengubah filter mengembalikan `page` ke 1.
 * Komponen pemakainya harus berada di dalam `<Suspense>`.
 */
export function useFilterParams() {
  const pathname = usePathname();
  const search = useSearchParams();

  const get = useCallback((name: string) => search.get(name) ?? '', [search]);

  const set = useCallback(
    (name: string, value: string) => {
      const next = new URLSearchParams(window.location.search);
      if (value) next.set(name, value);
      else next.delete(name);
      next.delete('page');
      const query = next.toString();
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [pathname],
  );

  return { get, set };
}
