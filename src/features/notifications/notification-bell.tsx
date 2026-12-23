'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellIcon, CheckCheckIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import {
  markAllRead,
  markRead,
  notificationKeys,
  notificationListQuery,
  unreadCountQuery,
} from './api';
import { notificationHref, notificationModuleLabel } from './routing';

export function NotificationBell() {
  const allowed = useCan('notifications', 'V');
  const canEdit = useCan('notifications', 'E');
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const count = useQuery({ ...unreadCountQuery, enabled: allowed });
  const recent = useQuery({
    ...notificationListQuery({ page: 1, limit: 6 }),
    enabled: allowed && open,
    meta: { errorToast: false },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  const readOne = useMutation({ mutationFn: markRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllRead, onSuccess: refresh });

  const unread = count.data?.unread ?? 0;
  if (!allowed) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-tour="notification-bell"
          className="relative"
          aria-label={unread > 0 ? `Notifikasi, ${String(unread)} belum dibaca` : 'Notifikasi'}
        >
          <BellIcon aria-hidden="true" />
          {unread > 0 ? (
            <>
              {/* Mobile App Bar (Figma 125:320): titik oranye menandakan ada notifikasi belum dibaca. */}
              <span
                aria-hidden="true"
                className="absolute top-2 right-2.5 size-2 rounded-full bg-brand lg:hidden"
              />
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 hidden min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground lg:flex"
              >
                {unread > 99 ? '99+' : unread}
              </span>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0 sm:w-[380px]">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Notifikasi</h2>
            {unread > 0 ? (
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {unread} baru
              </Badge>
            ) : null}
          </div>
          {canEdit && unread > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
              disabled={readAll.isPending}
              onClick={() => {
                readAll.mutate();
              }}
            >
              <CheckCheckIcon className="size-3.5" aria-hidden="true" />
              Tandai semua
            </Button>
          ) : null}
        </div>

        <div className="max-h-[360px] overflow-y-auto">
          {recent.isPending ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              Memuat notifikasi…
            </p>
          ) : recent.isError ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              Gagal memuat notifikasi terbaru.
            </p>
          ) : recent.data.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">
              Belum ada notifikasi.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.data.items.map((item) => {
                const href = notificationHref(item);
                const isUnread = !item.readAt;
                const handleOpen = () => {
                  if (canEdit && isUnread) {
                    readOne.mutate(item.id);
                  }
                  setOpen(false);
                };

                const content = (
                  <div className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        isUnread ? 'bg-primary' : 'bg-transparent',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {notificationModuleLabel(item.module)}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <p
                        className={cn(
                          'mt-1 text-xs leading-snug break-words',
                          isUnread ? 'font-semibold text-foreground' : 'text-foreground/90',
                        )}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs break-words text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                  </div>
                );

                return (
                  <li
                    key={item.id}
                    className={cn(
                      'transition-colors hover:bg-muted/40',
                      isUnread && 'bg-primary/[0.03]',
                    )}
                  >
                    {href ? (
                      <Link href={href} onClick={handleOpen} className="block px-4 py-3">
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpen}
                        className="block w-full px-4 py-3 text-left"
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-border px-4 py-2.5 text-center">
          <Link
            href="/notifications"
            onClick={() => {
              setOpen(false);
            }}
            className="text-xs font-medium text-primary hover:underline"
          >
            Lihat semua notifikasi
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
