import { api, type ApiSchema, unwrap } from '@/lib/api';

import { ACTIONS, MODULE_KEYS, type Permission } from './permissions';

export interface Session {
  user: {
    id: string;
    username: string;
    fullName: string;
    /** Kunci role, mis. `owner`. Untuk ditampilkan; hak diperiksa lewat `can()`. */
    role: string;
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
  const { id, username, fullName, role, mustChangePassword, permissions } = me;
  return {
    user: { id, username, fullName, role },
    mustChangePassword,
    permissions: new Set(permissions),
  };
}

export const apiSessionSource: SessionSource = {
  load: async (signal) => toSession(await unwrap(api.GET('/api/v1/auth/me', { signal }))),
};

const DEV_SESSION: Session = {
  user: { id: 'dev', username: 'dev', fullName: 'Pengembang (mode dev)', role: 'owner' },
  mustChangePassword: false,
  permissions: new Set(
    MODULE_KEYS.flatMap((module) => ACTIONS.map((action): Permission => `${module}:${action}`)),
  ),
};

export const devSessionSource: SessionSource = {
  load: () => Promise.resolve(DEV_SESSION),
  initial: DEV_SESSION,
};
