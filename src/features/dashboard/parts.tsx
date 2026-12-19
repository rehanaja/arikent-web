import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/status-badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Kartu angka (Figma "Data/Statistic card"). `subtle` untuk kartu di dalam kartu kaca lain. */
export function StatCard({
  label,
  value,
  note,
  subtle = false,
}: {
  label: string;
  value: ReactNode;
  note: string;
  subtle?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-xl p-6',
        subtle ? 'glass-subtle' : 'glass-panel',
      )}
    >
      <p className="text-sm font-medium text-secondary-foreground">{label}</p>
      <p className="text-[2rem] leading-10 font-semibold tabular-nums">{value}</p>
      <p className="text-xs leading-4 text-secondary-foreground">{note}</p>
    </div>
  );
}

/** Tombol teks kecil berupa tautan (Figma "Action/Button" Ghost S). */
export function GhostLink({ href, children }: { href: Route; children: ReactNode }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-xs')}>
      {children}
    </Link>
  );
}

/** Kartu berjudul dengan satu tautan di kanan atas (Figma "Kartu · …"). */
export function ListCard({
  title,
  action,
  footer,
  className,
  children,
}: {
  title: string;
  action?: { label: string; href: Route };
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn('flex min-w-0 flex-col gap-2 rounded-xl glass-panel p-6', className)}
    >
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 text-base leading-6 font-semibold">{title}</h2>
        {action ? <GhostLink href={action.href}>{action.label}</GhostLink> : null}
      </div>
      {children}
      {footer ? <p className="text-xs leading-4 text-muted-foreground">{footer}</p> : null}
    </section>
  );
}

/** Baris daftar Hi-Fi: ikon, judul, keterangan, badge, dan aksi. */
export function ListItem({
  icon,
  title,
  description,
  badge,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  badge?: { tone: StatusTone; label: string };
  action?: { label: string; href: Route };
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3">
      <div
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg glass-subtle [&_svg]:size-5"
      >
        {icon}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm leading-5 font-medium break-words">{title}</p>
        <p className="text-xs leading-4 break-words text-secondary-foreground">{description}</p>
      </div>
      {badge ? <StatusBadge tone={badge.tone} label={badge.label} /> : null}
      {action ? <GhostLink href={action.href}>{action.label}</GhostLink> : null}
    </li>
  );
}
