'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense } from 'react';

import { FilterBar, SelectFilter } from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { TruncationNotice } from '@/components/common/truncation-notice';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import { markAllRead, markRead, notificationKeys, notificationListQuery } from './api';

/** Halaman tujuan menurut jenis objek; jenis lain tidak punya halaman sendiri. */
const ROUTES: Record<string, string> = {
  booking: '/bookings',
  event: '/events',
  inquiry: '/inquiries',
  invoice: '/invoices',
  transaction: '/transactions',
};

function Notifications() {
  const queryClient = useQueryClient();
  const canEdit = useCan('notifications', 'E');
  const unreadOnly = useFilterParams().get('tampil') === 'belum';
  const list = useQuery(
    notificationListQuery({ page: 1, limit: 100, ...(unreadOnly ? { unread: true } : {}) }),
  );
  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  const read = useMutation({ mutationFn: markRead, onSuccess: refresh });
  const readAll = useMutation({ mutationFn: markAllRead, onSuccess: refresh });

  return (
    <Section
      title="Daftar"
      actions={
        canEdit ? (
          <Button
            variant="outline"
            size="sm"
            disabled={readAll.isPending}
            onClick={() => {
              readAll.mutate();
            }}
          >
            Tandai semua dibaca
          </Button>
        ) : null
      }
    >
      <FilterBar>
        <SelectFilter
          label="Tampilkan"
          name="tampil"
          allLabel="Semua"
          options={[{ value: 'belum', label: 'Belum dibaca' }]}
        />
      </FilterBar>
      <QueryState query={list}>
        {(page) => (
          <>
            {page.items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada notifikasi.</p>
            ) : (
              <ul className="flex flex-col divide-y">
                {page.items.map((item) => {
                  const route = ROUTES[item.objectType];
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className={item.readAt ? 'break-words' : 'font-semibold break-words'}>
                          {item.title}
                        </p>
                        <p className="break-words">{item.body}</p>
                        <p className="text-muted-foreground">{formatDateTime(item.createdAt)}</p>
                        {route ? (
                          <TextLink href={`${route}/${item.objectId}`}>Buka</TextLink>
                        ) : null}
                      </div>
                      {canEdit && !item.readAt ? (
                        <Button
                          variant="outline"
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
                    </li>
                  );
                })}
              </ul>
            )}
            <TruncationNotice
              shown={page.items.length}
              total={page.meta.total}
              hint="Tampilkan yang belum dibaca untuk mempersempit."
            />
          </>
        )}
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
