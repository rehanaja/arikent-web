import { WifiOffIcon } from 'lucide-react';
import type { Metadata } from 'next';

import { BrandLogo } from '@/components/common/brand-logo';

import { OfflineRetryButton } from './retry-button';

export const metadata: Metadata = {
  title: 'Sedang Offline',
  description: 'Koneksi internet terputus — Arikent ERP membutuhkan jaringan aktif.',
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <section className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="flex items-center gap-3">
          <BrandLogo size="md" />
          <div className="text-left leading-tight">
            <p className="text-sm font-semibold text-foreground">Arikent ERP</p>
            <p className="text-xs text-muted-foreground">Music Entertainment</p>
          </div>
        </div>

        <div className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <WifiOffIcon className="size-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-semibold text-foreground">Koneksi internet terputus</h1>
          <p className="text-sm text-muted-foreground">
            Arikent ERP membutuhkan koneksi aktif agar data jadwal, penugasan, dan transaksi tetap
            akurat dan terbaru. Periksa jaringan Anda lalu coba muat ulang.
          </p>
        </div>

        <OfflineRetryButton />
      </section>
    </main>
  );
}
