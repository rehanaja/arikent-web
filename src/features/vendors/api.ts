import { queryOptions } from '@tanstack/react-query';

import type { LookupSource } from '@/components/common/form/fields';
import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Vendor = ApiSchema<'VendorDto'>;
export type VendorUsage = ApiSchema<'VendorUsageDto'>;
export type UsageStatus = VendorUsage['status'];
export const USAGE_STATUSES: UsageStatus[] = [
  'Diajukan',
  'Disetujui',
  'Dipesan',
  'Terpenuhi',
  'Dibatalkan',
];
export const vendorKeys = createQueryKeys('vendors');
export const usageKeys = createQueryKeys('vendor-usages');

export const vendorListQuery = (params: { page: number; limit: number; search?: string }) =>
  queryOptions({
    queryKey: vendorKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/vendors', { params: { query: params }, signal })),
  });

export const vendorLookup: LookupSource = {
  key: vendorKeys.lists(),
  load: async (search, signal) => {
    const page = await unwrap(
      api.GET('/api/v1/vendors', {
        params: { query: { limit: PAGINATION.maxLimit, ...(search ? { search } : {}) } },
        signal,
      }),
    );
    return page.items.map((item) => ({ value: item.id, label: item.name }));
  },
};

export const usageListQuery = (params: {
  page?: number;
  limit?: number;
  status?: UsageStatus;
  bookingId?: string;
}) =>
  queryOptions({
    queryKey: usageKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/vendor-usages', { params: { query: params }, signal })),
  });

export const usageQuery = (id: string) =>
  queryOptions({
    queryKey: usageKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/vendor-usages/{id}', { params: { path: { id } }, signal })),
  });

export const createVendor = (body: ApiSchema<'CreateVendorDto'>) =>
  unwrap(api.POST('/api/v1/vendors', { body }));
export const updateVendor = (id: string, body: ApiSchema<'UpdateVendorDto'>) =>
  unwrap(api.PATCH('/api/v1/vendors/{id}', { params: { path: { id } }, body }));
export const archiveVendor = (id: string) =>
  unwrap(api.POST('/api/v1/vendors/{id}/archive', { params: { path: { id } } }));
export const createUsage = (
  bookingId: string,
  eventId: string,
  body: ApiSchema<'CreateVendorUsageDto'>,
) =>
  unwrap(
    api.POST('/api/v1/bookings/{id}/events/{eventId}/vendor-usages', {
      params: { path: { id: bookingId, eventId } },
      body,
    }),
  );
const usagePath = (id: string) => ({ params: { path: { id } } });
export const approveUsage = (id: string) =>
  unwrap(api.POST('/api/v1/vendor-usages/{id}/approve', usagePath(id)));
export const orderUsage = (id: string) =>
  unwrap(api.POST('/api/v1/vendor-usages/{id}/order', usagePath(id)));
export const fulfillUsage = (id: string) =>
  unwrap(api.POST('/api/v1/vendor-usages/{id}/fulfill', usagePath(id)));
export const confirmUsageSchedule = (id: string, body: ApiSchema<'ConfirmVendorScheduleDto'>) =>
  unwrap(api.POST('/api/v1/vendor-usages/{id}/confirm-schedule', { ...usagePath(id), body }));
export const cancelUsage = (id: string, reason: string) =>
  unwrap(api.POST('/api/v1/vendor-usages/{id}/cancel', { ...usagePath(id), body: { reason } }));
