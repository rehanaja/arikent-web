import { api, type ApiSchema, unwrap } from '@/lib/api';

export const login = (body: ApiSchema<'LoginDto'>) =>
  unwrap(api.POST('/api/v1/auth/login', { body }));
export const logout = () => unwrap(api.POST('/api/v1/auth/logout'));
export const changePassword = (body: ApiSchema<'ChangePasswordDto'>) =>
  unwrap(api.POST('/api/v1/auth/change-password', { body }));
export const requestRecovery = (body: ApiSchema<'RecoveryRequestDto'>) =>
  unwrap(api.POST('/api/v1/auth/recovery/request', { body }));
export const resetPassword = (body: ApiSchema<'RecoveryResetDto'>) =>
  unwrap(api.POST('/api/v1/auth/recovery/reset', { body }));
export const verifyRecoveryEmail = (body: ApiSchema<'RecoveryTokenDto'>) =>
  unwrap(api.POST('/api/v1/auth/recovery-email/verify', { body }));
