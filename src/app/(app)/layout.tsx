import type { ReactNode } from 'react';

import { AppShell } from '@/components/layout/app-shell';
import { SessionProvider } from '@/lib/auth';

// Halaman terproteksi: `src/proxy.ts` memeriksa cookie, `SessionProvider` memuat sesinya.
export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
