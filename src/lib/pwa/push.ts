export interface BrowserPushPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/** Konversi kunci publik VAPID (base64url) ke `Uint8Array` untuk `PushManager.subscribe`. */
export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function subscribeBrowserPush(publicKey: string): Promise<BrowserPushPayload> {
  if (!isPushSupported()) {
    throw new Error('Browser ini tidak mendukung Web Push Notification.');
  }
  const permission =
    Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      'Izin notifikasi ditolak browser. Aktifkan izin notifikasi di pengaturan situs.',
    );
  }
  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('Data langganan push dari browser tidak lengkap.');
  }
  return {
    endpoint: json.endpoint,
    keys: { p256dh, auth },
  };
}

/** Memutus langganan Web Push di browser dan mengembalikan endpoint yang dicabut (jika ada). */
export async function unsubscribeBrowserPush(): Promise<string | null> {
  if (!isPushSupported()) return null;
  const existing = await getCurrentPushSubscription();
  if (!existing) return null;
  const { endpoint } = existing;
  await existing.unsubscribe();
  return endpoint;
}
