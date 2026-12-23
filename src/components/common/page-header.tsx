import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Tombol aksi halaman. */
  actions?: ReactNode;
}

/** Judul halaman (`h1`) beserta aksinya (Desktop: kartu kaca; Mobile: ringkas di atas latar). */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 py-1 lg:flex-row lg:items-center lg:justify-between lg:rounded-xl lg:glass-panel lg:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl leading-7 font-semibold lg:text-2xl lg:leading-8">{title}</h1>
        {description ? (
          <p className="text-xs leading-4 text-muted-foreground lg:text-sm lg:leading-5">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>
      ) : null}
    </div>
  );
}
