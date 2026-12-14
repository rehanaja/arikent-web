'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { KeyRoundIcon, TriangleAlertIcon } from 'lucide-react';
import { createContext, type ReactNode, useContext } from 'react';

import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';
import { api, ErrorCode, isApiError, unwrap } from '@/lib/api';
import { useOnUnauthenticated } from '@/lib/query';

import { authMode } from './mode';
import { loginPath } from './redirect';
import { replaceLocation } from './replace-location';
import { apiSessionSource, devSessionSource, type Session, type SessionSource } from './session';

const SessionContext = createContext<Session | null>(null);

export const SESSION_QUERY_KEY = ['session'] as const;

const defaultSource = authMode === 'api' ? apiSessionSource : devSessionSource;

// Muat ulang penuh, bukan navigasi klien: seluruh cache data pengguna lama ikut terbuang.
function redirectToLogin() {
  const { pathname, search, hash } = window.location;
  replaceLocation(loginPath(`${pathname}${search}${hash}`));
}

function LogoutButton() {
  const logout = useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/auth/logout')),
    onSuccess: () => {
      replaceLocation('/login');
    },
  });
  return (
    <Button
      variant="outline"
      disabled={logout.isPending}
      onClick={() => {
        logout.mutate();
      }}
    >
      Keluar
    </Button>
  );
}

/**
 * Memuat sesi sebelum merender halaman terproteksi, dan mengalihkan ke `/login` saat API
 * membalas `UNAUTHENTICATED`. Ini kenyamanan UI; otorisasi tetap dilakukan API.
 */
export function SessionProvider({
  children,
  source = defaultSource,
}: {
  children: ReactNode;
  source?: SessionSource;
}) {
  useOnUnauthenticated(redirectToLogin);
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: ({ signal }) => source.load(signal),
    initialData: source.initial,
    throwOnError: false,
    meta: { errorToast: false },
  });

  const unauthenticated = isApiError(error) && error.code === ErrorCode.UNAUTHENTICATED;

  // Data lama dipertahankan bila hanya penyegaran yang gagal.
  if (data && !unauthenticated) {
    if (data.mustChangePassword) {
      return (
        <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-3">
          <EmptyState
            as="h1"
            icon={KeyRoundIcon}
            title="Ganti password sementara"
            description="Akun ini harus mengganti password sebelum dipakai. Form ganti password belum tersedia; hubungi administrator."
            action={<LogoutButton />}
          />
        </main>
      );
    }
    return <SessionContext value={data}>{children}</SessionContext>;
  }

  if (error && !unauthenticated) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-3">
        <div role="alert">
          <EmptyState
            as="h1"
            icon={TriangleAlertIcon}
            title="Sesi tidak bisa diperiksa"
            description={error.message}
            action={
              <Button disabled={isFetching} onClick={() => void refetch()}>
                Coba lagi
              </Button>
            }
          />
        </div>
      </main>
    );
  }

  return (
    <p role="status" className="flex min-h-dvh items-center justify-center text-sm">
      {unauthenticated ? 'Mengalihkan ke halaman masuk…' : 'Memeriksa sesi…'}
    </p>
  );
}

/** Sesi pengguna. Hanya tersedia di dalam `SessionProvider` (halaman `(app)`). */
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession harus dipakai di dalam SessionProvider');
  return session;
}
