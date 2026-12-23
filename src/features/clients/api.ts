import { queryOptions } from '@tanstack/react-query';

import type { LookupSource } from '@/components/common/form/fields';
import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Client = ApiSchema<'ClientDto'>;
export const CLIENT_TYPES = ['Perorangan', 'Organisasi'] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];
export const clientKeys = createQueryKeys('clients');

export interface ClientFilter {
  page: number;
  limit: number;
  search?: string;
  clientType?: ClientType;
  archived?: boolean;
}

export const clientListQuery = (params: ClientFilter) =>
  queryOptions({
    queryKey: clientKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/clients', { params: { query: params }, signal })),
  });

export const clientQuery = (id: string) =>
  queryOptions({
    queryKey: clientKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/clients/{id}', { params: { path: { id } }, signal })),
  });

/** Pilihan klien untuk field `lookup`. */
export const clientLookup: LookupSource = {
  key: clientKeys.lists(),
  load: async (search, signal) => {
    const page = await unwrap(
      api.GET('/api/v1/clients', {
        params: { query: { limit: PAGINATION.maxLimit, ...(search ? { search } : {}) } },
        signal,
      }),
    );
    return page.items.map((item) => ({ value: item.id, label: `${item.name} (${item.code})` }));
  },
};

export const createClient = (body: ApiSchema<'CreateClientDto'>) =>
  unwrap(api.POST('/api/v1/clients', { body }));
export const updateClient = (id: string, body: ApiSchema<'UpdateClientDto'>) =>
  unwrap(api.PATCH('/api/v1/clients/{id}', { params: { path: { id } }, body }));
export const archiveClient = (id: string) =>
  unwrap(api.POST('/api/v1/clients/{id}/archive', { params: { path: { id } } }));
