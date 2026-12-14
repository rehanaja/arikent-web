import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Package = ApiSchema<'PackageDto'>;
export type PackageDetail = ApiSchema<'PackageDetailDto'>;
export const packageKeys = createQueryKeys('packages');

/** OpenAPI menandai `composition` sebagai objek tanpa properti; isinya sebenarnya bebas. */
export type VersionInput = Omit<ApiSchema<'PackageVersionInputDto'>, 'composition'> & {
  composition: Record<string, string>;
};

export interface PackageFilter {
  page: number;
  limit: number;
  search?: string;
  archived?: boolean;
}

export const packageListQuery = (params: PackageFilter) =>
  queryOptions({
    queryKey: packageKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/packages', { params: { query: params }, signal })),
  });

export const packageQuery = (id: string) =>
  queryOptions({
    queryKey: packageKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/packages/{id}', { params: { path: { id } }, signal })),
  });

export const createPackage = (
  body: Omit<ApiSchema<'CreatePackageDto'>, 'version'> & { version: VersionInput },
) => unwrap(api.POST('/api/v1/packages', { body: body as ApiSchema<'CreatePackageDto'> }));
export const updatePackage = (id: string, body: ApiSchema<'UpdatePackageDto'>) =>
  unwrap(api.PATCH('/api/v1/packages/{id}', { params: { path: { id } }, body }));
export const addPackageVersion = (id: string, body: VersionInput) =>
  unwrap(
    api.POST('/api/v1/packages/{id}/versions', {
      params: { path: { id } },
      body: body as ApiSchema<'PackageVersionInputDto'>,
    }),
  );
export const archivePackage = (id: string) =>
  unwrap(api.POST('/api/v1/packages/{id}/archive', { params: { path: { id } } }));
