import { describe, expect, it } from 'vitest';

import {
  findRouteMeta,
  mobileTabsForRole,
  moduleLabel,
  moduleScopeHint,
  navigationForRole,
  sidebarMenuLabelsForPermissions,
} from './navigation';

describe('navigationForRole', () => {
  it('menampilkan Beranda dan Operasional (Jadwal Saya, Event Saya) untuk Operator tanpa Resource/Scheduling', () => {
    const groups = navigationForRole('operator');
    expect(groups[0]?.items.map((item) => item.label)).toEqual(['Beranda']);
    expect(groups[1]?.label).toBe('Operasional');
    expect(groups[1]?.items.map((item) => item.label)).toEqual(['Jadwal Saya', 'Event Saya']);
    const allModules = groups.flatMap((g) => g.items.map((i) => i.label));
    expect(allModules).not.toContain('Scheduling');
  });
});

describe('mobileTabsForRole', () => {
  it('memetakan tab utama mobile per role sesuai Figma Mobile/Bottom nav', () => {
    expect(mobileTabsForRole('owner').map((t) => t.label)).toEqual([
      'Beranda',
      'Booking',
      'Scheduling',
      'Payment',
    ]);
    expect(mobileTabsForRole('admin_client_vendor').map((t) => t.label)).toEqual([
      'Beranda',
      'Inquiry',
      'Booking',
      'Invoice',
    ]);
    expect(mobileTabsForRole('admin_talent_sound').map((t) => t.label)).toEqual([
      'Beranda',
      'Scheduling',
      'Event',
      'Booking',
    ]);
    expect(mobileTabsForRole('admin_marketing').map((t) => t.label)).toEqual([
      'Beranda',
      'Packages',
      'Marketing',
    ]);
    expect(mobileTabsForRole('operator').map((t) => t.label)).toEqual([
      'Beranda',
      'Jadwal Saya',
      'Event Saya',
    ]);
  });
});

describe('findRouteMeta', () => {
  it('membedakan halaman root dan halaman detail untuk tombol kembali mobile', () => {
    expect(findRouteMeta('/clients')).toEqual({ title: 'Clients', parentHref: null });
    expect(findRouteMeta('/clients/abc-123')).toEqual({
      title: 'Clients',
      parentHref: '/clients',
    });
    expect(findRouteMeta('/bookings/bk-001')).toEqual({
      title: 'Booking',
      parentHref: '/bookings',
    });
    expect(findRouteMeta('/notifications')).toEqual({ title: 'Notifikasi', parentHref: null });
    expect(findRouteMeta('/down-payments/dp-1')).toEqual({
      title: 'Verifikasi DP',
      parentHref: '/down-payments',
    });
    expect(findRouteMeta('/scheduling', 'operator')).toEqual({
      title: 'Jadwal Saya',
      parentHref: null,
    });
    expect(findRouteMeta('/events/ev-1', 'operator')).toEqual({
      title: 'Event Saya',
      parentHref: '/events',
    });
  });
});

describe('moduleLabel dan sidebarMenuLabelsForPermissions', () => {
  it('memberi label Bahasa Indonesia untuk Notifikasi, Akun Saya, dan modul Operator', () => {
    expect(moduleLabel('notifications')).toBe('Notifikasi');
    expect(moduleLabel('my_account')).toBe('Akun Saya');
    expect(moduleLabel('scheduling', { role: 'operator', dataScope: 'own_assignments' })).toBe(
      'Jadwal Saya',
    );
    expect(
      moduleLabel('event_operations', { role: 'operator', dataScope: 'own_assignments' }),
    ).toBe('Event Saya');
    expect(moduleScopeHint('scheduling', 'own_assignments')).toContain('hanya jadwal');
    expect(moduleScopeHint('scheduling', 'all')).toBeNull();
  });

  it('menghitung daftar menu sidebar Operator secara sinkron dengan hak Read', () => {
    const operatorPerms = new Set([
      'dashboard:V',
      'scheduling:V',
      'event_operations:V',
      'event_operations:C',
      'event_operations:E',
      'notifications:V',
      'my_account:V',
    ]);
    expect(sidebarMenuLabelsForPermissions(operatorPerms, 'operator', 'own_assignments')).toEqual([
      'Beranda',
      'Jadwal Saya',
      'Event Saya',
    ]);
  });
});
