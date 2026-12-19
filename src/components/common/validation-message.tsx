import { CircleAlertIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const TONES = {
  error: { box: 'bg-error text-error-foreground', icon: CircleAlertIcon, role: 'alert' },
  warning: { box: 'bg-warning text-warning-foreground', icon: TriangleAlertIcon, role: 'status' },
} as const;

/**
 * Pesan validasi tingkat form (Figma "Feedback/Validation message"). Error menghalangi
 * kelanjutan dan diumumkan sebagai `alert`; warning perlu perhatian, diumumkan sebagai `status`.
 */
export function ValidationMessage({
  tone,
  children,
  className,
}: {
  tone: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  const { box, icon: Icon, role } = TONES[tone];
  return (
    <div
      role={role}
      className={cn('flex items-center gap-4 rounded-md p-3 text-xs leading-4', box, className)}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">{children}</p>
    </div>
  );
}
