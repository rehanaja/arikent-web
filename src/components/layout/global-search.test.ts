import { describe, expect, it } from 'vitest';

import { allowedQuickLinks } from './global-search';

describe('allowedQuickLinks (Global Search RBAC)', () => {
  it('membatasi pintasan Operator hanya pada Beranda, Jadwal Saya, Event Saya, Notifikasi, dan Akun', () => {
    const links = allowedQuickLinks({
      role: 'operator',
      dataScope: 'own_assignments',
      permissions: new Set([
        'dashboard:V',
        'scheduling:V',
        'event_operations:V',
        'notifications:V',
        'my_account:V',
      ]),
      canApprovePackage: false,
      canSubmitApproval: false,
    });
    const labels = links.map((item) => item.label);
    expect(labels).toEqual(['Beranda', 'Jadwal Saya', 'Event Saya', 'Notifikasi', 'Akun Saya']);
    expect(labels).not.toContain('Clients');
    expect(labels).not.toContain('Booking');
    expect(labels).not.toContain('Add-on Paket');
  });

  it('menyertakan pintasan sub-halaman Packages (Add-on, Promosi, Approval) bagi Owner', () => {
    const links = allowedQuickLinks({
      role: 'owner',
      dataScope: 'all',
      permissions: new Set(['dashboard:V', 'packages:V', 'crm_clients:V']),
      canApprovePackage: true,
      canSubmitApproval: false,
    });
    const hrefs = links.map((item) => item.href);
    expect(hrefs).toContain('/packages/addons');
    expect(hrefs).toContain('/packages/promotions');
    expect(hrefs).toContain('/packages/approvals');
    expect(hrefs).toContain('/clients');
  });
});
