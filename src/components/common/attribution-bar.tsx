'use client';

import { PencilIcon, UserCheckIcon, UserPlusIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatDateTime } from '@/lib/format';

export interface AttributionUser {
  id: string;
  fullName: string;
}

export interface AttributionBarProps {
  createdBy?: AttributionUser | null;
  createdAt?: string | null;
  handledBy?: AttributionUser | null;
  /** Tampilkan slot PIC walaupun `handledBy` kosong (khusus Inquiry & Booking). */
  showPic?: boolean;
  updatedBy?: AttributionUser | null;
  updatedAt?: string | null;
  /** Tombol atau dialog untuk mengalihkan PIC, ditampilkan di samping nama PIC. */
  reassignSlot?: ReactNode;
}

export function AttributionBar({
  createdBy,
  createdAt,
  handledBy,
  showPic = false,
  updatedBy,
  updatedAt,
  reassignSlot,
}: AttributionBarProps) {
  const hasCreated = Boolean(createdBy ?? createdAt);
  const hasPic = showPic || Boolean(handledBy);
  const hasUpdated = Boolean(
    updatedBy ?? (updatedAt && updatedAt !== createdAt ? updatedAt : null),
  );

  if (!hasCreated && !hasPic && !hasUpdated) {
    return null;
  }

  return (
    <div
      aria-label="Informasi atribusi data"
      className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-border bg-card/80 px-4 py-3 text-xs text-muted-foreground"
    >
      {hasCreated ? (
        <div className="flex items-center gap-1.5">
          <UserPlusIcon className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span>Dibuat oleh:</span>
          <span className="font-medium text-foreground">{createdBy?.fullName ?? 'Sistem'}</span>
          {createdAt ? (
            <span className="text-muted-foreground">· {formatDateTime(createdAt)}</span>
          ) : null}
        </div>
      ) : null}

      {hasPic ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <UserCheckIcon
            className="size-3.5 shrink-0 text-muted-foreground/80"
            aria-hidden="true"
          />
          <span>PIC:</span>
          <span className="font-medium text-foreground">
            {handledBy?.fullName ?? 'Belum ditetapkan'}
          </span>
          {reassignSlot ? <span className="ml-1">{reassignSlot}</span> : null}
        </div>
      ) : null}

      {hasUpdated ? (
        <div className="flex items-center gap-1.5">
          <PencilIcon className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span>Terakhir diubah:</span>
          <span className="font-medium text-foreground">{updatedBy?.fullName ?? 'Sistem'}</span>
          {updatedAt ? (
            <span className="text-muted-foreground">· {formatDateTime(updatedAt)}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
