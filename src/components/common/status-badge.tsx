import {
  CircleAlertIcon,
  CircleCheckIcon,
  EllipsisIcon,
  InfoIcon,
  type LucideIcon,
  TriangleAlertIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const TONES: Record<StatusTone, { Icon: LucideIcon; className: string }> = {
  success: { Icon: CircleCheckIcon, className: 'bg-success text-success-foreground' },
  warning: { Icon: TriangleAlertIcon, className: 'bg-warning text-warning-foreground' },
  error: { Icon: CircleAlertIcon, className: 'bg-error text-error-foreground' },
  info: { Icon: InfoIcon, className: 'bg-info text-info-foreground' },
  neutral: { Icon: EllipsisIcon, className: 'bg-neutral-status text-neutral-status-foreground' },
};

/** "Data/Badge" di Figma: warna selalu disertai ikon dan label. */
export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  const { Icon, className } = TONES[tone];
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium',
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
