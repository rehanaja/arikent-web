import { MusicIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Kartu masuk (Figma "Kartu masuk"): merek, judul `h1`, dan isi (formulir beserta catatan kaki). */
export function LoginCard({
  expired = false,
  children,
}: {
  /** Sesi berakhir: judul dan penjelasan berganti. */
  expired?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6 rounded-2xl glass-panel p-6 sm:p-10">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white"
        >
          <MusicIcon className="size-[22px]" />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-base leading-6 font-semibold">Arikent ERP</p>
          <p className="text-xs leading-4 text-muted-foreground">Arikent Music Entertainment</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl leading-8 font-semibold">
          {expired ? 'Sesi Anda berakhir' : 'Masuk ke Arikent ERP'}
        </h1>
        <p className="text-sm text-secondary-foreground">
          {expired ? 'Masuk kembali untuk melanjutkan pekerjaan.' : 'Gunakan akun individual Anda.'}
        </p>
      </div>
      {children}
    </section>
  );
}
