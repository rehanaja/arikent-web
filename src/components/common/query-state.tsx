'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorCode, isApiError } from '@/lib/api';

/**
 * Keadaan muat dan gagal untuk satu query. Pakai bersama `meta: { errorToast: false }` tidak
 * wajib; pesan di sini tetap tampil setelah toast hilang.
 */
export function QueryState<TData>({
  query,
  children,
}: {
  query: UseQueryResult<TData>;
  children: (data: TData) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);

  if (query.error) {
    const notFound = isApiError(query.error) && query.error.code === ErrorCode.NOT_FOUND;
    return (
      <div role="alert" className="flex flex-col items-start gap-2 text-sm">
        <p>{notFound ? 'Data tidak ditemukan.' : query.error.message}</p>
        {notFound ? null : (
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        )}
      </div>
    );
  }

  return (
    <div role="status" aria-label="Memuat" className="flex flex-col gap-2">
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-1/2" />
    </div>
  );
}
