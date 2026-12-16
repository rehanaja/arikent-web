import { describe, expect, it } from 'vitest';

import { actionCodes } from '@/lib/auth/labels';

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
});
