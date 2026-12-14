'use client';

import { TriangleAlertIcon } from 'lucide-react';
import { useEffect } from 'react';

import { AccessDenied } from '@/components/common/access-denied';
import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { isForbiddenError } from '@/lib/query/retry';

export interface ErrorBoundaryProps {
  error: unknown;
  retry: () => void;
}

/** Isi bersama `error.tsx`. Pesan asli error tidak ditampilkan ke pengguna. */
export function ErrorFallback({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  if (isForbiddenError(error)) return <AccessDenied />;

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
