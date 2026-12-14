'use client';

import { useCallback, useSyncExternalStore } from 'react';

const KEY = 'arikent.sidebar-collapsed';
const listeners = new Set<() => void>();

// Cadangan bila localStorage diblokir: pilihan tetap berlaku selama halaman terbuka.
let memory: boolean | null = null;

function read(): boolean {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Pilihan sidebar lebar/rail, disimpan per browser. */
export function useSidebarCollapsed(): [boolean, () => void] {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    memory = !read();
    try {
      window.localStorage.setItem(KEY, memory ? '1' : '0');
    } catch {
      // Penyimpanan tidak tersedia; nilai di `memory` sudah cukup.
    }
    for (const listener of listeners) listener();
  }, []);
  return [collapsed, toggle];
}
