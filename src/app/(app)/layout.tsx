import type { ReactNode } from 'react';

import { AppShell } from '@/components/layout/app-shell';

// Layout halaman yang akan diproteksi; pemeriksaan sesi dipasang di sini pada W-09.
export default function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AppShell>{children}</AppShell>;
}
