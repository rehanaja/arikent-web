'use client';

import { useMutation } from '@tanstack/react-query';

import { replaceLocation } from '@/lib/auth/replace-location';

import { logout } from './api';

/** Keluar lalu muat ulang ke halaman masuk, sehingga cache data pengguna ikut terbuang. */
export function useLogout() {
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      replaceLocation('/login');
    },
  });
}
