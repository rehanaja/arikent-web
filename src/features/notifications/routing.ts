import type { Route } from 'next';

import { DISPLAY_TIME_ZONE } from '@/lib/format';

export const NOTIFICATION_MODULE_OPTIONS = [
  { value: 'inquiry', label: 'Inquiry' },
  { value: 'booking', label: 'Booking' },
  { value: 'packages', label: 'Paket' },
  { value: 'event_operations', label: 'Event Operations' },
  { value: 'scheduling', label: 'Penjadwalan' },
  { value: 'vendor_usage', label: 'Pemakaian Vendor' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'payment_tracking', label: 'Pembayaran' },
  { value: 'income_expenses', label: 'Keuangan' },
  { value: 'honor_event_cost', label: 'Honor & Biaya Event' },
  { value: 'role_permission', label: 'Akses & Role' },
] as const;

export type NotificationModuleFilter = (typeof NOTIFICATION_MODULE_OPTIONS)[number]['value'];

const MODULE_LABELS: Record<string, string> = Object.fromEntries(
  NOTIFICATION_MODULE_OPTIONS.map((item) => [item.value, item.label]),
);

export function notificationModuleLabel(module: string): string {
  return MODULE_LABELS[module] ?? module;
}

const OBJECT_ROUTES: Record<string, string> = {
  booking: '/bookings',
  event: '/events',
  inquiry: '/inquiries',
  invoice: '/invoices',
  package: '/packages',
  transaction: '/transactions',
  vendor_usage: '/vendor-usages',
};

export function notificationHref(item: { objectType: string; objectId: string }): Route | null {
  if (item.objectType === 'user') {
    return '/akun';
  }
  if (item.objectType === 'package_approval') {
    return '/packages/approvals';
  }
  if (item.objectType === 'package_addon') {
    return '/packages/addons';
  }
  if (item.objectType === 'promotion') {
    return '/packages/promotions';
  }
  const base = OBJECT_ROUTES[item.objectType];
  if (!base || !item.objectId) return null;
  return `${base}/${item.objectId}` as Route;
}

const dateKeyWib = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: DISPLAY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const dayDiffWib = (itemDate: Date, now: Date): number => {
  const [iy, im, id] = dateKeyWib(itemDate).split('-').map(Number);
  const [ny, nm, nd] = dateKeyWib(now).split('-').map(Number);
  const itemUtc = Date.UTC(iy ?? 0, (im ?? 1) - 1, id ?? 1);
  const nowUtc = Date.UTC(ny ?? 0, (nm ?? 1) - 1, nd ?? 1);
  return Math.round((nowUtc - itemUtc) / 86_400_000);
};

export interface NotificationGroup<T> {
  label: string;
  items: T[];
}

export function groupNotificationsByDate<T extends { createdAt: string }>(
  items: readonly T[],
  now: Date = new Date(),
): NotificationGroup<T>[] {
  const buckets = new Map<string, T[]>();
  const order = ['Hari ini', 'Kemarin', 'Minggu ini', 'Sebelumnya'];

  for (const item of items) {
    const parsed = new Date(item.createdAt);
    const diff = Number.isNaN(parsed.getTime()) ? 999 : dayDiffWib(parsed, now);
    const label =
      diff <= 0 ? 'Hari ini' : diff === 1 ? 'Kemarin' : diff <= 7 ? 'Minggu ini' : 'Sebelumnya';
    const existing = buckets.get(label);
    if (existing) {
      existing.push(item);
    } else {
      buckets.set(label, [item]);
    }
  }

  return order
    .filter((label) => buckets.has(label))
    .map((label) => ({ label, items: buckets.get(label) ?? [] }));
}
