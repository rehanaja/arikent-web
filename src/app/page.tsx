import Link from 'next/link';

import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';

// Halaman sementara. Diganti redirect ke /dashboard pada W-07.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-start justify-center gap-4 p-8">
      <div className="flex w-full items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold">Arikent ERP</h1>
        <ThemeToggle />
      </div>
      <p className="text-muted-foreground">Frontend sedang disiapkan.</p>
      <Button asChild variant="outline">
        <Link href="/ui-demo">Lihat contoh komponen</Link>
      </Button>
    </main>
  );
}
