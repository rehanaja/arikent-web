'use client';

import type { ReactNode } from 'react';

import { type Action, can, type Capability, hasCapability, type ModuleKey } from './permissions';
import { useSession } from './session-provider';

export function useCan(module: ModuleKey, action: Action): boolean {
  return can(useSession().permissions, module, action);
}

export function useCapability(capability: Capability): boolean {
  return hasCapability(useSession().permissions, capability);
}

/** Benar bila role hanya boleh melihat acara/tugas yang ditugaskan kepadanya (`own_assignments`). */
export function useIsOwnScope(): boolean {
  const { user } = useSession();
  return user.dataScope === 'own_assignments';
}

/**
 * Menyembunyikan aksi UI dari pengguna tanpa hak. Bukan pengaman: API tetap memeriksa.
 *
 * @example
 * <Can module="invoice" action="A"><Button>Setujui</Button></Can>
 */
export function Can({
  module,
  action,
  children,
  fallback = null,
}: {
  module: ModuleKey;
  action: Action;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return useCan(module, action) ? children : fallback;
}
