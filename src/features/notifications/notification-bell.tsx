'use client';

import { useQuery } from '@tanstack/react-query';
import { BellIcon } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';

import { unreadCountQuery } from './api';

export function NotificationBell() {
  const allowed = useCan('notifications', 'V');
  const count = useQuery({ ...unreadCountQuery, enabled: allowed });
  const unread = count.data?.unread ?? 0;
  if (!allowed) return null;

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link
        href="/notifications"
        aria-label={unread > 0 ? `Notifikasi, ${String(unread)} belum dibaca` : 'Notifikasi'}
      >
        <BellIcon aria-hidden="true" />
        {unread > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
