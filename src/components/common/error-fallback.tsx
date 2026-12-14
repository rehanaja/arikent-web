'use client';

import { QueryClientContext } from '@tanstack/react-query';
import { TriangleAlertIcon } from 'lucide-react';
import { useContext, useEffect } from 'react';

import { AccessDenied } from '@/components/common/access-denied';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { isForbiddenError } from '@/lib/query/retry';

export interface ErrorBoundaryProps {
  error: unknown;
  retry: () => void;
}

/**
 * Membuang query 403 saat halaman ditinggalkan, agar kunjungan berikutnya bertanya lagi ke API
 * (tanpa ini TanStack Query melempar ulang error dari cache).
 */
function Forbidden() {
  // Context, bukan `useQueryClient`: `global-error.tsx` tidak punya provider.
  const queryClient = useContext(QueryClientContext);
  useEffect(
    () => () => {
      queryClient?.removeQueries({ predicate: (query) => isForbiddenError(query.state.error) });
    },
    [queryClient],
  );
  return <AccessDenied />;
}

/** Isi bersama `error.tsx`. Pesan asli error tidak ditampilkan ke pengguna. */
export function ErrorFallback({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  if (isForbiddenError(error)) return <Forbidden />;

  const digest =
    error instanceof Error && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : null;

  return (
    <div role="alert">
      <EmptyState
        as="h1"
        icon={TriangleAlertIcon}
        title="Terjadi kesalahan"
        description={
          <>
            Halaman ini gagal ditampilkan. Coba lagi; bila masih gagal, hubungi administrator.
            {digest ? <span className="block">Kode: {digest}</span> : null}
          </>
        }
        action={
          <Button
            onClick={() => {
              retry();
            }}
          >
            Coba lagi
          </Button>
        }
      />
    </div>
  );
}
