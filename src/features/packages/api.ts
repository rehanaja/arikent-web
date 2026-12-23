import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import type { paths } from '@/lib/api/schema';
import { createQueryKeys } from '@/lib/query';

export type Package = ApiSchema<'PackageDto'>;
export type PackageDetail = ApiSchema<'PackageDetailDto'>;
export type PackageStatus = Package['status'];
export type PackageAddon = ApiSchema<'PackageAddonDto'>;
export type PackageApproval = ApiSchema<'PackageApprovalDto'>;
export type ApprovalStatus = PackageApproval['status'];
export type ApprovalTargetType = PackageApproval['targetType'];
export type Promotion = ApiSchema<'PromotionDto'>;
export type PromotionStatus = Promotion['status'];

export const packageKeys = createQueryKeys('packages');
export const addonKeys = createQueryKeys('package-addons');
export const approvalKeys = createQueryKeys('package-approvals');
export const promotionKeys = createQueryKeys('promotions');

/** OpenAPI menandai `composition` sebagai objek tanpa properti; isinya sebenarnya bebas. */
export type VersionInput = Omit<ApiSchema<'PackageVersionInputDto'>, 'composition'> & {
  composition: Record<string, string>;
};

export type PackageListParams = NonNullable<
  paths['/api/v1/packages']['get']['parameters']['query']
>;
export type AddonListParams = NonNullable<
  paths['/api/v1/package-addons']['get']['parameters']['query']
>;
export type ApprovalListParams = NonNullable<
  paths['/api/v1/package-approvals']['get']['parameters']['query']
>;
export type PromotionListParams = NonNullable<
  paths['/api/v1/promotions']['get']['parameters']['query']
>;

export const packagePoliciesQuery = queryOptions({
  queryKey: ['packages', 'policies'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/packages/policies', { signal })),
});

export const packageListQuery = (params: PackageListParams) =>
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

export const updatePackageDraft = (id: string, body: VersionInput) =>
  unwrap(
    api.PATCH('/api/v1/packages/{id}/draft', {
      params: { path: { id } },
      body: body as ApiSchema<'PackageVersionInputDto'>,
    }),
  );

export const publishPackage = (id: string) =>
  unwrap(api.POST('/api/v1/packages/{id}/publish', { params: { path: { id } } }));

export const deactivatePackage = (id: string, reason?: string) =>
  unwrap(
    api.POST('/api/v1/packages/{id}/deactivate', {
      params: { path: { id } },
      body: reason ? { reason } : {},
    }),
  );

export const addPackageVersion = (id: string, body: VersionInput) =>
  unwrap(
    api.POST('/api/v1/packages/{id}/versions', {
      params: { path: { id } },
      body: body as ApiSchema<'PackageVersionInputDto'>,
    }),
  );

export const archivePackage = (id: string) =>
  unwrap(api.POST('/api/v1/packages/{id}/archive', { params: { path: { id } } }));

// --- Add-ons ---

export const addonListQuery = (params: AddonListParams) =>
  queryOptions({
    queryKey: addonKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/package-addons', { params: { query: params }, signal })),
  });

export const createAddon = (body: ApiSchema<'CreateAddonDto'>) =>
  unwrap(api.POST('/api/v1/package-addons', { body }));

export const updateAddon = (id: string, body: ApiSchema<'UpdateAddonDto'>) =>
  unwrap(api.PATCH('/api/v1/package-addons/{id}', { params: { path: { id } }, body }));

export const publishAddon = (id: string) =>
  unwrap(api.POST('/api/v1/package-addons/{id}/publish', { params: { path: { id } } }));

export const deactivateAddon = (id: string, reason?: string) =>
  unwrap(
    api.POST('/api/v1/package-addons/{id}/deactivate', {
      params: { path: { id } },
      body: reason ? { reason } : {},
    }),
  );

export const archiveAddon = (id: string) =>
  unwrap(api.POST('/api/v1/package-addons/{id}/archive', { params: { path: { id } } }));

// --- Approvals ---

export const approvalSummaryQuery = queryOptions({
  queryKey: approvalKeys.detail('summary'),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/package-approvals/summary', { signal })),
  meta: { errorToast: false },
});

export const approvalListQuery = (params: ApprovalListParams) =>
  queryOptions({
    queryKey: approvalKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/package-approvals', { params: { query: params }, signal })),
  });

export type SubmitApprovalInput = Omit<ApiSchema<'SubmitApprovalDto'>, 'proposedPayload'> & {
  proposedPayload?: Record<string, unknown>;
};

export type ResubmitApprovalInput = Omit<ApiSchema<'ResubmitApprovalDto'>, 'proposedPayload'> & {
  proposedPayload?: Record<string, unknown>;
};

export const submitApproval = (body: SubmitApprovalInput) =>
  unwrap(api.POST('/api/v1/package-approvals', { body: body as ApiSchema<'SubmitApprovalDto'> }));

export const resubmitApproval = (id: string, body: ResubmitApprovalInput) =>
  unwrap(
    api.POST('/api/v1/package-approvals/{id}/resubmit', {
      params: { path: { id } },
      body: body as ApiSchema<'ResubmitApprovalDto'>,
    }),
  );

export const withdrawApproval = (id: string) =>
  unwrap(api.POST('/api/v1/package-approvals/{id}/withdraw', { params: { path: { id } } }));

export const approveRequest = (id: string, body: ApiSchema<'ApproveRequestDto'>) =>
  unwrap(api.POST('/api/v1/package-approvals/{id}/approve', { params: { path: { id } }, body }));

export const requestApprovalRevision = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/package-approvals/{id}/request-revision', {
      params: { path: { id } },
      body: { reason },
    }),
  );

export const rejectApproval = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/package-approvals/{id}/reject', {
      params: { path: { id } },
      body: { reason },
    }),
  );

// --- Promotions ---

export const promotionListQuery = (params: PromotionListParams) =>
  queryOptions({
    queryKey: promotionKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/promotions', { params: { query: params }, signal })),
  });

export const createPromotion = (body: ApiSchema<'CreatePromotionDto'>) =>
  unwrap(api.POST('/api/v1/promotions', { body }));

export const updatePromotion = (id: string, body: ApiSchema<'UpdatePromotionDto'>) =>
  unwrap(api.PATCH('/api/v1/promotions/{id}', { params: { path: { id } }, body }));

export const activatePromotion = (id: string) =>
  unwrap(api.POST('/api/v1/promotions/{id}/activate', { params: { path: { id } } }));

export const pausePromotion = (id: string, reason?: string) =>
  unwrap(
    api.POST('/api/v1/promotions/{id}/pause', {
      params: { path: { id } },
      body: reason ? { reason } : {},
    }),
  );

export const archivePromotion = (id: string) =>
  unwrap(api.POST('/api/v1/promotions/{id}/archive', { params: { path: { id } } }));
