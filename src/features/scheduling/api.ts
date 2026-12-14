import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Allocation = ApiSchema<'AllocationDto'>;
export type Hold = ApiSchema<'HoldDto'>;
export type DurationConfig = ApiSchema<'DurationConfigDto'>;
export const allocationKeys = createQueryKeys('allocations');
export const holdKeys = createQueryKeys('schedule-holds');
export const scheduleSettingKeys = createQueryKeys('schedule-settings');

export interface AllocationFilter {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  resourceType?: Allocation['resourceType'];
  bookingId?: string;
}

export const allocationListQuery = (params: AllocationFilter) =>
  queryOptions({
    queryKey: allocationKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/allocations', { params: { query: params }, signal })),
  });

export const holdListQuery = (params: { page: number; limit: number; status?: Hold['status'] }) =>
  queryOptions({
    queryKey: holdKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/schedule-holds', { params: { query: params }, signal })),
  });

export const durationConfigsQuery = queryOptions({
  queryKey: scheduleSettingKeys.list({ kind: 'durations' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/duration-configs', { signal })),
});

export const holdDurationQuery = queryOptions({
  queryKey: scheduleSettingKeys.list({ kind: 'hold' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settings/schedule-hold', { signal })),
});

export const createAllocation = (
  bookingId: string,
  eventId: string,
  body: ApiSchema<'CreateAllocationDto'>,
) =>
  unwrap(
    api.POST('/api/v1/bookings/{id}/events/{eventId}/allocations', {
      params: { path: { id: bookingId, eventId } },
      body,
    }),
  );
export const releaseAllocation = (id: string) =>
  unwrap(api.POST('/api/v1/allocations/{id}/release', { params: { path: { id } } }));
export const createHold = (body: ApiSchema<'CreateHoldDto'>) =>
  unwrap(api.POST('/api/v1/schedule-holds', { body }));
export const releaseHold = (id: string) =>
  unwrap(api.POST('/api/v1/schedule-holds/{id}/release', { params: { path: { id } } }));
export const saveDurationConfig = (body: DurationConfig) =>
  unwrap(api.PUT('/api/v1/duration-configs', { body }));
export const saveHoldDuration = (hours: number) =>
  unwrap(api.PUT('/api/v1/settings/schedule-hold', { body: { hours } }));
