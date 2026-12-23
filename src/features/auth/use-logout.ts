'use client';

import { useMutation } from '@tanstack/react-query';

import { unsubscribePush } from '@/features/notifications/api';
import { replaceLocation } from '@/lib/auth/replace-location';
import { unsubscribeBrowserPush } from '@/lib/pwa/push';

import { logout } from './api';

/** Keluar lalu muat ulang ke halaman masuk, sehingga cache data & push perangkat ikut dibersihkan. */
export function useLogout() {
  return useMutation({
    mutationFn: async () => {
      try {
        const endpoint = await unsubscribeBrowserPush();
        if (endpoint) {
          await unsubscribePush({ endpoint });
        }
      } catch {
        // Pembersihan push bersifat best-effort; server tetap mencabut subscription sesi saat logout.
      }
      return logout();
    },
    onSuccess: () => {
      replaceLocation('/login');
    },
  });
}
