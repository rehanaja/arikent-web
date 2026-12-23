'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellOffIcon, BellRingIcon, SendIcon } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';

import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { usePwaInstall } from '@/components/providers/pwa-provider';
import { Button } from '@/components/ui/button';
import {
  notificationKeys,
  pushConfigQuery,
  sendTestPush,
  subscribePush,
  unsubscribePush,
} from '@/features/notifications/api';
import { useCan } from '@/lib/auth';
import {
  getCurrentPushSubscription,
  isPushSupported,
  subscribeBrowserPush,
  unsubscribeBrowserPush,
} from '@/lib/pwa/push';

const noop = () => () => undefined;

export function PushNotificationsCard() {
  const canViewNotifications = useCan('notifications', 'V');
  const { isIosInstallable } = usePwaInstall();
  const queryClient = useQueryClient();

  const supported = useSyncExternalStore(
    noop,
    () => isPushSupported(),
    () => false,
  );
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const configQuery = useQuery({
    ...pushConfigQuery,
    enabled: canViewNotifications,
  });

  useEffect(() => {
    if (!supported) return;
    let active = true;
    void getCurrentPushSubscription()
      .then((sub) => {
        if (!active) return;
        setDeviceSubscribed(sub !== null);
        setPermissionDenied(Notification.permission === 'denied');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [supported]);

  const enableMutation = useMutation({
    mutationFn: async () => {
      const publicKey = configQuery.data?.publicKey;
      if (!publicKey) {
        throw new Error('Konfigurasi VAPID belum aktif di server.');
      }
      const payload = await subscribeBrowserPush(publicKey);
      return subscribePush(payload);
    },
    onSuccess: () => {
      setDeviceSubscribed(true);
      setPermissionDenied(false);
      toast.success('Notifikasi push diaktifkan di perangkat ini.');
      void queryClient.invalidateQueries({ queryKey: notificationKeys.detail('push-config') });
    },
    onError: (err) => {
      if (supported && Notification.permission === 'denied') {
        setPermissionDenied(true);
      }
      toast.error(err instanceof Error ? err.message : 'Gagal mengaktifkan notifikasi push.');
    },
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      const endpoint = await unsubscribeBrowserPush();
      if (endpoint) {
        await unsubscribePush({ endpoint });
      }
    },
    onSuccess: () => {
      setDeviceSubscribed(false);
      toast.success('Notifikasi push dinonaktifkan di perangkat ini.');
      void queryClient.invalidateQueries({ queryKey: notificationKeys.detail('push-config') });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menonaktifkan notifikasi push.');
    },
  });

  const testMutation = useMutation({
    mutationFn: sendTestPush,
    onSuccess: (res) => {
      if (res.sent > 0) {
        toast.success(`Notifikasi uji terkirim ke ${res.sent} perangkat.`);
      } else {
        toast.info('Belum ada perangkat aktif yang menerima notifikasi uji.');
      }
    },
  });

  if (!canViewNotifications) return null;

  const serverEnabled = configQuery.data?.enabled ?? false;
  const subscribedCount = configQuery.data?.subscribedCount ?? 0;

  return (
    <Section
      title="Notifikasi Push Perangkat"
      description="Terima pemberitahuan langsung di perangkat walau tab browser ditutup."
      actions={
        deviceSubscribed ? (
          <StatusBadge tone="success" label="Aktif" />
        ) : (
          <StatusBadge tone="neutral" label="Belum aktif" />
        )
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        {isIosInstallable ? (
          <p className="rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            Di iPhone/iPad (iOS 16.4+), pasang Arikent ERP ke <strong>Layar Utama</strong> terlebih
            dahulu (Bagikan → Tambah ke Layar Utama) agar notifikasi push dapat diaktifkan.
          </p>
        ) : null}

        {!supported && !isIosInstallable ? (
          <p className="text-xs text-muted-foreground">
            Browser atau perangkat ini belum mendukung Web Push Notification.
          </p>
        ) : null}

        {supported && !configQuery.isLoading && !serverEnabled ? (
          <p className="text-xs text-muted-foreground">
            Web Push belum diaktifkan pada server (kunci VAPID belum dikonfigurasi).
          </p>
        ) : null}

        {permissionDenied ? (
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            Izin notifikasi sedang diblokir browser. Buka pengaturan situs di address bar untuk
            mengizinkan notifikasi.
          </p>
        ) : null}

        {supported && serverEnabled ? (
          <div className="flex flex-wrap items-center gap-2">
            {deviceSubscribed ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={testMutation.isPending}
                  onClick={() => {
                    testMutation.mutate();
                  }}
                >
                  <SendIcon className="mr-1.5 size-4" aria-hidden="true" />
                  Kirim Uji Notifikasi
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disableMutation.isPending}
                  onClick={() => {
                    disableMutation.mutate();
                  }}
                >
                  <BellOffIcon className="mr-1.5 size-4" aria-hidden="true" />
                  Nonaktifkan di Perangkat Ini
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={enableMutation.isPending || permissionDenied}
                onClick={() => {
                  enableMutation.mutate();
                }}
              >
                <BellRingIcon className="mr-1.5 size-4" aria-hidden="true" />
                Aktifkan di Perangkat Ini
              </Button>
            )}
          </div>
        ) : null}

        <p className="text-xs text-muted-foreground">
          {subscribedCount > 0 ? `${subscribedCount} perangkat terdaftar pada akun ini. ` : ''}
          Notifikasi perangkat tidak menampilkan nominal uang dan otomatis dicabut saat Anda keluar.
        </p>
      </div>
    </Section>
  );
}
