import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type DpPolicy = ApiSchema<'DpPolicyDto'>;
export type SettlementPolicy = ApiSchema<'SettlementPolicyDto'>;
export const policyKeys = createQueryKeys('policies');

export const dpPoliciesQuery = queryOptions({
  queryKey: policyKeys.list({ kind: 'dp' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/dp-policies', { signal })),
});
export const settlementPoliciesQuery = queryOptions({
  queryKey: policyKeys.list({ kind: 'settlement' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settlement-policies', { signal })),
});

export const createDpPolicy = (body: ApiSchema<'CreateDpPolicyDto'>) =>
  unwrap(api.POST('/api/v1/dp-policies', { body }));
export const archiveDpPolicy = (id: string) =>
  unwrap(api.POST('/api/v1/dp-policies/{id}/archive', { params: { path: { id } } }));
export const createSettlementPolicy = (body: ApiSchema<'CreateSettlementPolicyDto'>) =>
  unwrap(api.POST('/api/v1/settlement-policies', { body }));
export const archiveSettlementPolicy = (id: string) =>
  unwrap(api.POST('/api/v1/settlement-policies/{id}/archive', { params: { path: { id } } }));
