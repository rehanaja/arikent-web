'use client';

import type { ReactNode } from 'react';

import { AccessDenied } from '@/components/common/access-denied';
import { type Action, type ModuleKey, useCan } from '@/lib/auth';

/** Pembungkus isi halaman modul; tanpa hak menampilkan halaman akses ditolak. */
export function RequirePermission({
  module,
  action = 'V',
  children,
}: {
  module: ModuleKey;
  action?: Action;
  children: ReactNode;
}) {
  return useCan(module, action) ? children : <AccessDenied />;
}
