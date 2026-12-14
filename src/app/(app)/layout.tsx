import type { ReactNode } from 'react';

import { AppShell } from '@/components/layout/app-shell';
import { ForcedPasswordChange } from '@/features/auth';
import { SessionProvider } from '@/lib/auth';

// Halaman terproteksi: `src/proxy.ts` memeriksa cookie, `SessionProvider` memuat sesinya.
export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SessionProvider passwordChange={<ForcedPasswordChange />}>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
