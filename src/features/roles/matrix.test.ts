import { describe, expect, it } from 'vitest';

import { actionCodes } from '@/lib/auth/labels';
import { activeCapabilities, effectiveModuleActions } from '@/lib/auth/permissions';

import { roleActions } from './api';
import { EDITABLE_MODULES, toggle, toPermissions } from './matrix';

describe('matriks role', () => {
  it('menampilkan huruf CRUD berurutan C R U D A X', () => {
    expect(actionCodes(['V', 'C', 'E', 'D', 'A', 'X'])).toBe('C R U D A X');
    expect(actionCodes(['V', 'E'])).toBe('R U');
  });

  it('membaca tindakan satu modul dari daftar API', () => {
    const role = { permissions: ['crm_clients:V', 'crm_clients:C', 'crm_vendors:V'] };
    expect(roleActions(role, 'crm_clients')).toEqual(['V', 'C']);
    expect(roleActions(role, 'invoice')).toEqual([]);
  });

  it('tindakan selain Read ikut menyalakan Read', () => {
    const draft = toggle(new Map(), 'invoice', 'C', true);
    expect([...(draft.get('invoice') ?? [])].sort()).toEqual(['C', 'V']);
  });

  it('mencabut Read mencabut semua tindakan modul', () => {
    let draft = toggle(new Map(), 'invoice', 'C', true);
    draft = toggle(draft, 'invoice', 'D', true);
    draft = toggle(draft, 'invoice', 'V', false);
    expect(draft.get('invoice')?.size).toBe(0);
  });

  it('membentuk body API berurutan', () => {
    const draft = toggle(toggle(new Map(), 'invoice', 'E', true), 'booking', 'V', true);
    expect(toPermissions(draft)).toEqual([
      { module: 'booking', action: 'V' },
      { module: 'invoice', action: 'V' },
      { module: 'invoice', action: 'E' },
    ]);
  });

  it('modul khusus Owner tidak bisa diatur', () => {
    expect(EDITABLE_MODULES).not.toContain('user_management');
    expect(EDITABLE_MODULES).not.toContain('role_permission');
    expect(EDITABLE_MODULES).toContain('invoice');
  });

  it('menampilkan tindakan yang benar-benar didukung modul untuk Super Admin (Owner)', () => {
    expect(effectiveModuleActions('dashboard', ['V', 'C', 'E', 'D', 'A', 'X'], true)).toEqual([
      'V',
    ]);
    expect(effectiveModuleActions('audit_log', ['V', 'C', 'E', 'D', 'A', 'X'], true)).toEqual([
      'V',
      'X',
    ]);
    expect(effectiveModuleActions('notifications', ['V', 'C', 'E', 'D', 'A', 'X'], true)).toEqual([
      'V',
      'E',
    ]);
  });

  it('menyaring kapabilitas yang modul induknya tidak memiliki izin Read (seperti Operator tanpa packages:V)', () => {
    expect(
      activeCapabilities(
        ['dashboard:V', 'scheduling:V', 'event_operations:V'],
        ['packages:view_non_public'],
        false,
      ),
    ).toEqual([]);
    expect(
      activeCapabilities(
        ['packages:V', 'booking:V'],
        ['packages:view_price', 'booking:convert'],
        false,
      ),
    ).toEqual(['packages:view_price', 'booking:convert']);
    expect(activeCapabilities([], [], true)).toContain('packages:manage_pricing');
  });
});
