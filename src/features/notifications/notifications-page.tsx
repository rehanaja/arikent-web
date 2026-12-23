'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheckIcon, ExternalLinkIcon } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import { FilterBar, SelectFilter } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TruncationNotice } from '@/components/common/truncation-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';
import { cn } from '@/lib/utils';

import {
  markAllRead,
  markRead,
  notificationKeys,
  type NotificationListParams,
  notificationListQuery,
} from './api';
import {
  groupNotificationsByDate,
  NOTIFICATION_MODULE_OPTIONS,
  notificationHref,
  notificationModuleLabel,
} from './routing';

const ALLOWED_MODULES = new Set<string>(NOTIFICATION_MODULE_OPTIONS.map((item) => item.value));

function Notifications() {
  const queryClient = useQueryClient();
  const canEdit = useCan('notifications', 'E');
  const params = useFilterParams();
  const unreadOnly = params.get('tampil') === 'belum';
  const rawModule = params.get('modul');
  const moduleFilter =
    rawModule && ALLOWED_MODULES.has(rawModule)
      ? (rawModule as NotificationListParams['module'])
      : undefined;

  const list = useQuery(
    notificationListQuery({
      page: 1,
      limit: 100,
      ...(unreadOnly ? { unread: true } : {}),
      ...(moduleFilter ? { module: moduleFilter } : {}),
    }),
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  const read = useMutation({ mutationFn: markRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllRead, onSuccess: refresh });

  return (
    <Section
      title="Pusat notifikasi"
      description="Pemberitahuan dua arah terkait perubahan data dan penugasan yang relevan dengan peran Anda."
      actions={
        canEdit ? (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={readAll.isPending}
            onClick={() => {
              readAll.mutate();
            }}
          >
            <CheckCheckIcon className="size-3.5" aria-hidden="true" />
            Tandai semua dibaca
          </Button>
        ) : null
      }
    >
      <FilterBar>
        <SelectFilter
          label="Status"
          name="tampil"
          allLabel="Semua"
          options={[{ value: 'belum', label: 'Belum dibaca' }]}
        />
        <SelectFilter
          label="Modul"
          name="modul"
          allLabel="Semua modul"
          options={[...NOTIFICATION_MODULE_OPTIONS]}
        />
      </FilterBar>
      <QueryState query={list}>
        {(page) => {
          const groups = groupNotificationsByDate(page.items);
          return (
            <>
              {page.items.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">
                  Tidak ada notifikasi untuk filter yang dipilih.
                </p>
              ) : (
                <div className="flex flex-col gap-5">
                  {groups.map((group) => (
                    <div key={group.label} className="flex flex-col gap-2">
                      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {group.label}
                      </h3>
                      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
                        {group.items.map((item) => {
                          const href = notificationHref(item);
                          const isUnread = !item.readAt;
                          return (
                            <li
                              key={item.id}
                              className={cn(
                                'flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 text-sm',
                                isUnread && 'bg-primary/[0.03]',
                              )}
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'mt-1.5 size-2 shrink-0 rounded-full',
                                    isUnread ? 'bg-primary' : 'bg-transparent',
                                  )}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                      variant="secondary"
                                      className="h-5 px-1.5 text-[10px] font-medium"
                                    >
                                      {notificationModuleLabel(item.module)}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                      {formatDateTime(item.createdAt)}
                                    </span>
                                  </div>
                                  <p
                                    className={cn(
                                      'mt-1 break-words',
                                      isUnread
                                        ? 'font-semibold text-foreground'
                                        : 'text-foreground',
                                    )}
                                  >
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 break-words text-muted-foreground">
                                    {item.body}
                                  </p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                {href ? (
                                  <Button asChild variant="outline" size="sm" className="gap-1">
                                    <Link
                                      href={href}
                                      onClick={() => {
                                        if (canEdit && isUnread) {
                                          read.mutate(item.id);
                                        }
                                      }}
                                    >
                                      Buka
                                      <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
                                    </Link>
                                  </Button>
                                ) : null}
                                {canEdit && isUnread ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    aria-label={`Tandai dibaca: ${item.title}`}
                                    disabled={read.isPending}
                                    onClick={() => {
                                      read.mutate(item.id);
                                    }}
                                  >
                                    Tandai dibaca
                                  </Button>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              <TruncationNotice
                shown={page.items.length}
                total={page.meta.total}
                hint="Gunakan filter status atau modul untuk mempersempit hasil."
              />
            </>
          );
        }}
      </QueryState>
    </Section>
  );
}

export function NotificationsPage() {
  return (
    <RequirePermission module="notifications">
      <PageHeader title="Notifikasi" />
      <Suspense>
        <Notifications />
      </Suspense>
    </RequirePermission>
  );
}
