'use client';

import { useEffect, useRef } from 'react';

type Listener = () => void;

const listeners = new Set<Listener>();

/**
 * Dipanggil handler error global saat API membalas `UNAUTHENTICATED`. Mengembalikan `false`
 * bila tidak ada listener, agar error tidak hilang tanpa jejak.
 */
export function emitUnauthenticated(): boolean {
  for (const listener of listeners) listener();
  return listeners.size > 0;
}

/** Mendaftarkan listener sesi berakhir; mengembalikan fungsi untuk berhenti. */
export function onUnauthenticated(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Menjalankan `callback` setiap kali query/mutation gagal dengan `UNAUTHENTICATED`
 * (sesi tidak ada atau kedaluwarsa). Dipakai `SessionProvider` untuk mengalihkan ke login.
 * Beberapa query bisa gagal bersamaan; `callback` sebaiknya idempoten.
 */
export function useOnUnauthenticated(callback: Listener): void {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  }, [callback]);
  useEffect(
    () =>
      onUnauthenticated(() => {
        latest.current();
      }),
    [],
  );
}
