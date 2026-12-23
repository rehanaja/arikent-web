import { describe, expect, it } from 'vitest';

import { groupNotificationsByDate, notificationHref, notificationModuleLabel } from './routing';

describe('notification routing & grouping', () => {
  it('memetakan semua objectType penting ke halaman tujuan yang benar', () => {
    expect(notificationHref({ objectType: 'inquiry', objectId: 'id-1' })).toBe('/inquiries/id-1');
    expect(notificationHref({ objectType: 'booking', objectId: 'id-2' })).toBe('/bookings/id-2');
    expect(notificationHref({ objectType: 'package', objectId: 'id-3' })).toBe('/packages/id-3');
    expect(notificationHref({ objectType: 'vendor_usage', objectId: 'id-4' })).toBe(
      '/vendor-usages/id-4',
    );
    expect(notificationHref({ objectType: 'user', objectId: 'id-5' })).toBe('/akun');
    expect(notificationHref({ objectType: 'unknown', objectId: 'id-6' })).toBeNull();
  });

  it('mengelompokkan notifikasi menurut tanggal WIB', () => {
    const now = new Date('2026-12-22T12:00:00+07:00');
    const groups = groupNotificationsByDate(
      [
        { id: '1', createdAt: '2026-12-22T09:00:00+07:00' },
        { id: '2', createdAt: '2026-12-21T20:00:00+07:00' },
        { id: '3', createdAt: '2026-12-18T10:00:00+07:00' },
        { id: '4', createdAt: '2026-11-01T10:00:00+07:00' },
      ],
      now,
    );
    expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
      ['Hari ini', ['1']],
      ['Kemarin', ['2']],
      ['Minggu ini', ['3']],
      ['Sebelumnya', ['4']],
    ]);
  });

  it('mengembalikan label modul yang ramah pengguna', () => {
    expect(notificationModuleLabel('packages')).toBe('Paket');
    expect(notificationModuleLabel('vendor_usage')).toBe('Pemakaian Vendor');
  });
});
