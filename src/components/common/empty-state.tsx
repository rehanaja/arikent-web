import { InboxIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  /** `h1` bila keadaan kosong ini satu-satunya isi halaman. */
  as?: 'h1' | 'h2';
  action?: ReactNode;
}

/** Keadaan kosong, tidak ditemukan, atau gagal: ikon, penjelasan, dan satu aksi. */
export function EmptyState({
  title,
  description,
  icon: Icon = InboxIcon,
  as: Heading = 'h2',
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl glass-panel px-4 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-lg glass-subtle">
        <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
      </span>
      <Heading className="text-base font-semibold">{title}</Heading>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}
