import { describe, expect, it } from 'vitest';

import { MODULE_KEYS } from '@/lib/auth/permissions';
import { ROLE_KEYS } from '@/lib/auth/roles';

import { MATRIX, roleActions } from './matrix';

describe('matriks role', () => {
  it('memuat semua modul hak akses', () => {
    expect(Object.keys(MATRIX).sort()).toEqual([...MODULE_KEYS].sort());
  });

  it('memberi tindakan berurutan menurut ACTIONS', () => {
    expect(roleActions('scheduling', 'owner')).toEqual(['V', 'C', 'E', 'D', 'A', 'X']);
    expect(roleActions('crm_vendors', 'admin_talent_sound')).toEqual(['V']);
  });

  it('menolak semuanya bila tidak tercantum', () => {
    expect(roleActions('crm_clients', 'operator')).toEqual([]);
  });

  it('tidak pernah memberi tindakan tanpa View', () => {
    for (const key of MODULE_KEYS) {
      for (const role of ROLE_KEYS) {
        const actions = roleActions(key, role);
        if (actions.length > 0) expect(actions).toContain('V');
      }
    }
  });
});
