import type { ReactNode } from 'react';

import { ThemeToggle } from '@/components/common/theme-toggle';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col p-3">
      <div className="flex justify-end">
        <ThemeToggle />
      </div>
      <main className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-120">{children}</div>
      </main>
    </div>
  );
}
