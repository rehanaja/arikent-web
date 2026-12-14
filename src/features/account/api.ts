import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export const accountKeys = createQueryKeys('account');

export const sessionsQuery = queryOptions({
  queryKey: accountKeys.list({ of: 'sessions' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/auth/sessions', { signal })),
});

export const grantsQuery = queryOptions({
  queryKey: accountKeys.list({ of: 'grants' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/auth/grants', { signal })),
});

export const recoveryEmailQuery = queryOptions({
  queryKey: accountKeys.list({ of: 'recovery-email' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/auth/recovery-email', { signal })),
});

export const revokeSession = (id: string) =>
  unwrap(api.DELETE('/api/v1/auth/sessions/{id}', { params: { path: { id } } }));
export const revokeOtherSessions = () => unwrap(api.POST('/api/v1/auth/sessions/revoke-others'));
export const savePreferences = (body: ApiSchema<'PreferencesDto'>) =>
  unwrap(api.PUT('/api/v1/auth/preferences', { body }));
export const saveRecoveryEmail = (body: ApiSchema<'SetRecoveryEmailDto'>) =>
  unwrap(api.PUT('/api/v1/auth/recovery-email', { body }));
export const resendVerification = () => unwrap(api.POST('/api/v1/auth/recovery-email/resend'));
