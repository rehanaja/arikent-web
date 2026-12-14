'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';

import { accountKeys, revokeOtherSessions, revokeSession, sessionsQuery } from './api';

export function SessionsCard() {
  const queryClient = useQueryClient();
  const sessions = useQuery(sessionsQuery);
  const refresh = () => queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
  const revoke = useMutation({ mutationFn: revokeSession, onSuccess: refresh });
  const revokeOthers = useMutation({ mutationFn: revokeOtherSessions, onSuccess: refresh });

  return (
    <Section
      title="Sesi aktif"
      description="Perangkat yang sedang masuk dengan akun ini."
      actions={
        sessions.data?.some((item) => !item.current) ? (
          <ConfirmDialog
            trigger={
              <Button variant="outline" size="sm">
                Keluarkan semua sesi lain
              </Button>
            }
            title="Keluarkan semua sesi lain?"
            description="Perangkat lain harus masuk lagi."
            confirmLabel="Keluarkan"
            destructive
            onConfirm={() => revokeOthers.mutateAsync()}
          />
        ) : null
      }
    >
      <QueryState query={sessions}>
        {(items) => (
          <ul className="flex flex-col divide-y">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium break-words">
                    {item.userAgent ?? 'Perangkat tidak dikenal'}
                  </p>
                  <p className="text-muted-foreground">
                    {item.ip ?? 'IP tidak tercatat'} · terakhir aktif{' '}
                    {formatDateTime(item.lastSeenAt)}
                  </p>
                </div>
                {item.current ? (
                  <StatusBadge tone="success" label="Sesi ini" />
                ) : (
                  <ConfirmDialog
                    trigger={
                      <Button variant="outline" size="sm">
                        Keluarkan
                      </Button>
                    }
                    title="Keluarkan sesi ini?"
                    description="Perangkat itu harus masuk lagi."
                    confirmLabel="Keluarkan"
                    destructive
                    onConfirm={() => revoke.mutateAsync(item.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Section>
  );
}
