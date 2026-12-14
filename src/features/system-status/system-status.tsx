'use client';

import { useQuery } from '@tanstack/react-query';
import { RefreshCwIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/page-header';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { isApiError } from '@/lib/api';
import { EMPTY_VALUE, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import { HEALTH_REFETCH_MS, liveQuery, readyQuery } from './api';
import { apiStatus, databaseStatus } from './status';

function StatusCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function SystemStatus() {
  const live = useQuery(liveQuery);
  const ready = useQuery(readyQuery);
  const fetching = live.isFetching || ready.isFetching;
  const checkedAt = Math.max(
    live.dataUpdatedAt,
    live.errorUpdatedAt,
    ready.dataUpdatedAt,
    ready.errorUpdatedAt,
  );
  const error = live.error ?? ready.error;
  const version = live.data?.version ?? ready.data?.version;

  const refresh = () => {
    if (fetching) return;
    void live.refetch();
    void ready.refetch();
  };

  return (
    <>
      <PageHeader
        title="Status Sistem"
        description={`Kondisi arikent-api, diperiksa otomatis tiap ${String(HEALTH_REFETCH_MS / 1000)} detik.`}
        actions={
          // `aria-disabled`, bukan `disabled`: fokus keyboard tidak hilang saat memeriksa.
          <Button
            variant="outline"
            aria-disabled={fetching}
            className="aria-disabled:opacity-45"
            onClick={refresh}
          >
            <RefreshCwIcon
              className={cn(fetching && 'animate-spin motion-reduce:animate-none')}
              aria-hidden="true"
            />
            Periksa ulang
          </Button>
        }
      />

      {error ? (
        <div role="alert" className="rounded-xl border border-destructive bg-card p-4 text-sm">
          <p className="font-medium">
            {isApiError(error) ? error.message : 'Terjadi kesalahan yang tidak terduga.'}
          </p>
          {isApiError(error) && error.requestId ? (
            <p className="text-muted-foreground">ID permintaan: {error.requestId}</p>
          ) : null}
        </div>
      ) : null}

      <div aria-live="polite" className="grid gap-3 sm:grid-cols-3">
        <StatusCard title="API">
          <StatusBadge {...apiStatus(live)} />
        </StatusCard>
        <StatusCard title="Database">
          <StatusBadge {...databaseStatus(ready)} />
        </StatusCard>
        <StatusCard title="Versi aplikasi">
          <p className="text-sm">{version ?? EMPTY_VALUE}</p>
        </StatusCard>
      </div>

      <p className="px-1 text-xs text-muted-foreground">
        Terakhir dicek:{' '}
        {checkedAt ? formatDateTime(new Date(checkedAt).toISOString()) : EMPTY_VALUE}
      </p>
    </>
  );
}
