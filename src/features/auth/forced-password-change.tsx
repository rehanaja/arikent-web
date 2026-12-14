'use client';

import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { SESSION_QUERY_KEY } from '@/lib/auth/session-provider';

import { AuthCard } from './auth-card';
import { ChangePasswordForm } from './change-password-form';
import { useLogout } from './use-logout';

/** Satu-satunya layar bagi akun yang masih memakai password sementara. */
export function ForcedPasswordChange() {
  const queryClient = useQueryClient();
  const logout = useLogout();

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-3">
      <AuthCard
        title="Ganti password sementara"
        description="Password sementara harus diganti sebelum akun dipakai."
      >
        <ChangePasswordForm
          onChanged={() => queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })}
        />
      </AuthCard>
      <Button
        variant="outline"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
      >
        Keluar
      </Button>
    </main>
  );
}
