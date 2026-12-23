import { api, type ApiSchema, unwrap } from '@/lib/api';

import { ACTIONS, CAPABILITIES, type DataScope, MODULE_KEYS, type Permission } from './permissions';

export interface Session {
  user: {
    id: string;
    username: string;
    fullName: string;
    /** Kunci role, mis. `owner`. Untuk ditampilkan; hak diperiksa lewat `can()`. */
    role: string;
    /** Role Super Admin (Owner): memiliki semua hak secara otomatis. */
    isSuperAdmin: boolean;
    /** Cakupan data role: `all` atau `own_assignments` (mis. Operator). */
    dataScope: DataScope;
    /** Panduan pengguna baru (Help Me); default aktif, bisa dimatikan di Akun Saya. */
    helpGuideEnabled: boolean;
  };
  mustChangePassword: boolean;
  permissions: ReadonlySet<string>;
}

/** Asal data sesi; bisa diganti lewat prop `source` pada `SessionProvider`. */
export interface SessionSource {
  load: (signal?: AbortSignal) => Promise<Session>;
  /** Sesi yang sudah diketahui tanpa request (mode dev). */
  initial?: Session;
}

export function toSession(me: ApiSchema<'MeDto'>): Session {
  const {
    id,
    username,
    fullName,
    role,
    isSuperAdmin,
    dataScope,
    helpGuideEnabled,
    mustChangePassword,
    permissions,
  } = me;
  return {
    user: { id, username, fullName, role, isSuperAdmin, dataScope, helpGuideEnabled },
    mustChangePassword,
    permissions: new Set(permissions),
  };
}

export const apiSessionSource: SessionSource = {
  load: async (signal) => toSession(await unwrap(api.GET('/api/v1/auth/me', { signal }))),
};

const DEV_SESSION: Session = {
  user: {
    id: 'dev',
    username: 'dev',
    fullName: 'Pengembang (mode dev)',
    role: 'owner',
    isSuperAdmin: true,
    dataScope: 'all',
    helpGuideEnabled: true,
  },
  mustChangePassword: false,
  permissions: new Set([
    ...MODULE_KEYS.flatMap((module) => ACTIONS.map((action): Permission => `${module}:${action}`)),
    ...CAPABILITIES,
  ]),
};

export const devSessionSource: SessionSource = {
  load: () => Promise.resolve(DEV_SESSION),
  initial: DEV_SESSION,
};
