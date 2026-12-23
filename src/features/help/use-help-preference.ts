'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { savePreferences } from '@/features/account/api';
import { SESSION_QUERY_KEY } from '@/lib/auth';
import type { Session } from '@/lib/auth/session';

/**
 * Mengubah preferensi panduan pengguna baru (Help Me) di akun pengguna
 * dan langsung menyegarkan cache sesi tanpa perlu memuat ulang halaman.
 */
export function useHelpPreferenceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (helpGuideEnabled: boolean) => savePreferences({ helpGuideEnabled }),
    onSuccess: (_data, helpGuideEnabled) => {
      queryClient.setQueryData<Session>(SESSION_QUERY_KEY, (prev) =>
        prev
          ? {
              ...prev,
              user: { ...prev.user, helpGuideEnabled },
            }
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY });
      toast.success(
        helpGuideEnabled
          ? 'Panduan pengguna baru (Help Me) diaktifkan.'
          : 'Panduan Help Me dinonaktifkan. Anda dapat mengaktifkannya lagi di Akun Saya.',
      );
    },
  });
}
