import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/common/brand-logo';

/**
 * Kartu masuk (Figma Desktop "Kartu masuk" & Mobile "M · Auth · Login" 127:1418):
 * di mobile merek berada di atas kartu kaca; di desktop berada di dalam kartu.
 */
export function LoginCard({
  expired = false,
  children,
}: {
  /** Sesi berakhir: judul dan penjelasan berganti. */
  expired?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6 sm:rounded-2xl sm:glass-panel sm:p-10">
      <div className="flex items-center justify-center gap-3 sm:justify-start">
        <BrandLogo size="md" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-base leading-6 font-semibold">Arikent ERP</p>
          <p className="text-xs leading-4 text-muted-foreground">Arikent Music Entertainment</p>
        </div>
      </div>
      <div className="flex flex-col gap-6 rounded-2xl glass-panel p-6 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl leading-8 font-semibold">
            {expired ? 'Sesi Anda berakhir' : 'Masuk ke Arikent ERP'}
          </h1>
          <p className="text-sm text-secondary-foreground">
            {expired
              ? 'Masuk kembali untuk melanjutkan pekerjaan.'
              : 'Gunakan akun individual Anda.'}
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}
