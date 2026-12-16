import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import type { Action, ModuleKey } from '@/lib/auth/permissions';
import { createQueryKeys } from '@/lib/query';

export type Role = ApiSchema<'RoleDto'>;
export type RolePermission = ApiSchema<'RolePermissionDto'>;
export const roleKeys = createQueryKeys('roles');

export const roleListQuery = () =>
  queryOptions({
    queryKey: roleKeys.list({}),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/roles', { signal })),
  });

export const updateRolePermissions = (key: string, permissions: RolePermission[]) =>
  unwrap(
    api.PUT('/api/v1/roles/{key}/permissions', {
      params: { path: { key } },
      body: { permissions },
    }),
  );

/** Tindakan role pada satu modul, dari daftar "modul:tindakan" API. */
export function roleActions(role: Pick<Role, 'permissions'>, module: ModuleKey): Action[] {
  const prefix = `${module}:`;
  return role.permissions
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length) as Action);
}
