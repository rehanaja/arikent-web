import { describe, expect, it } from 'vitest';

import { authMode } from './mode';
import { can, hasCapability } from './permissions';
import { loginPath, safeNextPath } from './redirect';
import { apiSessionSource, devSessionSource, toSession } from './session';

describe('can dan hasCapability', () => {
  const permissions = new Set([
    'booking:V',
    'booking:C',
    'booking:convert',
    'invoice:A',
    'packages:view_price',
  ]);

  it('mensyaratkan hak tindakan dan View pada modulnya', () => {
    expect(can(permissions, 'booking', 'C')).toBe(true);
    expect(can(permissions, 'booking', 'D')).toBe(false);
    expect(can(permissions, 'invoice', 'A')).toBe(false);
  });

  it('mensyaratkan kapabilitas dan View pada modulnya', () => {
    expect(hasCapability(permissions, 'booking:convert')).toBe(true);
    expect(hasCapability(permissions, 'booking:view_price')).toBe(false);
    expect(hasCapability(permissions, 'packages:view_price')).toBe(false);
  });
});

describe('safeNextPath', () => {
  it('menerima path internal beserta query dan hash', () => {
    expect(safeNextPath('/clients?page=2#a')).toBe('/clients?page=2#a');
  });

  it.each([
    null,
    undefined,
    '',
    'clients',
    'https://jahat.id',
    '//jahat.id',
    '/\\jahat.id',
    '/\t/jahat.id',
    '/a/..//jahat.id',
    '/login?next=/x',
    '/api/v1/auth/logout',
    '/api',
    '/login/',
  ])('mengganti %j dengan beranda', (value) => {
    expect(safeNextPath(value)).toBe('/dashboard');
  });

  it('membentuk tautan login', () => {
    expect(loginPath('/dashboard')).toBe('/login');
    expect(loginPath('/x?a=1')).toBe('/login?next=%2Fx%3Fa%3D1');
    expect(loginPath('/dashboard', { expired: true })).toBe('/login?sesi=berakhir');
    expect(loginPath('/x', { expired: true })).toBe('/login?next=%2Fx&sesi=berakhir');
  });
});

describe('sumber sesi', () => {
  it('memetakan MeDto menjadi sesi', () => {
    const me = {
      id: '1',
      username: 'u',
      fullName: 'U',
      role: 'admin_talent_sound',
      isSuperAdmin: false,
      dataScope: 'all' as const,
      themePref: 'system',
      helpGuideEnabled: true,
      mustChangePassword: false,
      permissions: ['booking:V'],
    };

    expect(toSession(me)).toEqual({
      user: {
        id: '1',
        username: 'u',
        fullName: 'U',
        role: 'admin_talent_sound',
        isSuperAdmin: false,
        dataScope: 'all',
        helpGuideEnabled: true,
      },
      mustChangePassword: false,
      permissions: new Set(['booking:V']),
    });
  });

  it('memakai mode dev dengan semua hak di luar build production', async () => {
    expect(authMode).toBe('dev');
    const session = await devSessionSource.load();

    expect(can(session.permissions, 'audit_log', 'X')).toBe(true);
    expect(apiSessionSource.initial).toBeUndefined();
  });
});
