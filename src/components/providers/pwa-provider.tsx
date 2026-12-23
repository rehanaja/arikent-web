'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { toast } from 'sonner';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export interface PwaInstallContextValue {
  /** True bila browser mendukung prompt pemasangan native (Chrome/Edge/Android). */
  canPromptInstall: boolean;
  /** True bila perangkat iOS Safari dan aplikasi belum dipasang ke Home Screen. */
  isIosInstallable: boolean;
  /** True bila aplikasi sedang berjalan dalam mode terpasang (standalone). */
  isInstalled: boolean;
  /** Memicu dialog pemasangan native browser. */
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

const defaultContext: PwaInstallContextValue = {
  canPromptInstall: false,
  isIosInstallable: false,
  isInstalled: false,
  promptInstall: () => Promise.resolve('unavailable'),
};

const PwaInstallContext = createContext<PwaInstallContextValue>(defaultContext);

export function isIosDevice(userAgent: string): boolean {
  return /iPad|iPhone|iPod/i.test(userAgent);
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return mediaStandalone || nav.standalone === true;
}

const emptySubscribe = () => () => undefined;

function subscribeDisplayMode(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const mql =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;
  mql?.addEventListener('change', callback);
  window.addEventListener('appinstalled', callback);
  return () => {
    mql?.removeEventListener('change', callback);
    window.removeEventListener('appinstalled', callback);
  };
}

export function usePwaInstall(): PwaInstallContextValue {
  return useContext(PwaInstallContext);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedNow, setInstalledNow] = useState(false);

  const standaloneSnapshot = useSyncExternalStore(
    subscribeDisplayMode,
    () => isStandaloneMode(),
    () => false,
  );
  const isIos = useSyncExternalStore(
    emptySubscribe,
    () => isIosDevice(window.navigator.userAgent),
    () => false,
  );
  const isInstalled = standaloneSnapshot || installedNow;

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setInstalledNow(true);
      toast.success('Arikent ERP berhasil dipasang di perangkat Anda.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    let refreshing = false;
    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                toast.info('Versi baru Arikent ERP tersedia.', {
                  duration: Infinity,
                  action: {
                    label: 'Muat ulang',
                    onClick: () => {
                      installing.postMessage({ type: 'SKIP_WAITING' });
                    },
                  },
                });
              }
            });
          });
        })
        .catch(() => {
          // Registrasi SW bersifat progressive enhancement; tidak memblokir aplikasi.
        });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
    return outcome;
  }, [deferredPrompt]);

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      canPromptInstall: !isInstalled && deferredPrompt !== null,
      isIosInstallable: !isInstalled && isIos && deferredPrompt === null,
      isInstalled,
      promptInstall,
    }),
    [deferredPrompt, isInstalled, isIos, promptInstall],
  );

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>;
}
