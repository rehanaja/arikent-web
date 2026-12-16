import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type User = ApiSchema<'UserDto'>;
export type GrantModule = ApiSchema<'CreateGrantDto'>['module'];
export type GrantAction = ApiSchema<'CreateGrantDto'>['action'];
export const userKeys = createQueryKeys('users');

export const userListQuery = (params: { page: number; limit: number }) =>
  queryOptions({
    queryKey: userKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/users', { params: { query: params }, signal })),
  });

export const userGrantsQuery = (id: string) =>
  queryOptions({
    queryKey: userKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/users/{id}/grants', { params: { path: { id } }, signal })),
  });

export const createUser = (body: ApiSchema<'CreateUserDto'>) =>
  unwrap(api.POST('/api/v1/users', { body }));
export const updateUser = (id: string, body: ApiSchema<'UpdateUserDto'>) =>
  unwrap(api.PATCH('/api/v1/users/{id}', { params: { path: { id } }, body }));
export const deleteUser = (id: string) =>
  unwrap(api.DELETE('/api/v1/users/{id}', { params: { path: { id } } }));
export const resetPassword = (id: string) =>
  unwrap(api.POST('/api/v1/users/{id}/reset-password', { params: { path: { id } } }));
export const createGrant = (id: string, body: ApiSchema<'CreateGrantDto'>) =>
  unwrap(api.POST('/api/v1/users/{id}/grants', { params: { path: { id } }, body }));
export const revokeGrant = (id: string, grantId: string) =>
  unwrap(api.DELETE('/api/v1/users/{id}/grants/{grantId}', { params: { path: { id, grantId } } }));
