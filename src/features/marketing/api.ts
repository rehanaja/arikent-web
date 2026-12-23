import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Campaign = ApiSchema<'CampaignDto'>;
export type Activity = ApiSchema<'ActivityDto'>;
export type Idea = ApiSchema<'IdeaDto'>;
export type Content = ApiSchema<'ContentDto'>;
export type PlanStatus = Activity['status'];
export type EditableStatus = NonNullable<ApiSchema<'ActivityInputDto'>['status']>;
export const EDITABLE_STATUSES: EditableStatus[] = [
  'Draft',
  'Scheduled',
  'Active',
  'Paused',
  'Completed',
];

export const marketingKeys = createQueryKeys('marketing');

interface Page {
  page: number;
  limit: number;
  search?: string;
}

export const campaignListQuery = (params: Page) =>
  queryOptions({
    queryKey: marketingKeys.list({ kind: 'campaigns', ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/campaigns', { params: { query: params }, signal })),
  });
export const campaignQuery = (id: string) =>
  queryOptions({
    queryKey: [...marketingKeys.detail(id), 'campaign'],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/campaigns/{id}', { params: { path: { id } }, signal })),
  });
export const activityListQuery = (params: Page) =>
  queryOptions({
    queryKey: marketingKeys.list({ kind: 'activities', ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/promo-activities', { params: { query: params }, signal })),
  });
export const ideaListQuery = (params: Page) =>
  queryOptions({
    queryKey: marketingKeys.list({ kind: 'ideas', ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/content-ideas', { params: { query: params }, signal })),
  });
export const calendarQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: marketingKeys.list({ kind: 'calendar', from, to }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/content-calendar', { params: { query: { from, to } }, signal })),
  });
export const platformsQuery = queryOptions({
  queryKey: marketingKeys.list({ kind: 'platforms' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/content-platforms', { signal })),
});

/** Pilihan campaign dan paket untuk menautkan rencana. */
export const campaignOptionsQuery = queryOptions({
  queryKey: marketingKeys.list({ kind: 'campaign-options' }),
  queryFn: async ({ signal }) => {
    const page = await unwrap(
      api.GET('/api/v1/campaigns', { params: { query: { limit: PAGINATION.maxLimit } }, signal }),
    );
    return page.items.map((item) => ({ value: item.id, label: item.name }));
  },
});
export const packageChoicesQuery = queryOptions({
  queryKey: marketingKeys.list({ kind: 'package-options' }),
  queryFn: async ({ signal }) => {
    const page = await unwrap(
      api.GET('/api/v1/packages', { params: { query: { limit: PAGINATION.maxLimit } }, signal }),
    );
    return page.items.map((item) => ({ value: item.id, label: item.name }));
  },
});

const path = (id: string) => ({ params: { path: { id } } });

export const createCampaign = (body: ApiSchema<'CampaignInputDto'>) =>
  unwrap(api.POST('/api/v1/campaigns', { body }));
export const updateCampaign = (id: string, body: ApiSchema<'UpdateCampaignDto'>) =>
  unwrap(api.PATCH('/api/v1/campaigns/{id}', { ...path(id), body }));
export const deleteCampaign = (id: string) =>
  unwrap(api.DELETE('/api/v1/campaigns/{id}', path(id)));
export const createActivity = (body: ApiSchema<'ActivityInputDto'>) =>
  unwrap(api.POST('/api/v1/promo-activities', { body }));
export const updateActivity = (id: string, body: ApiSchema<'UpdateActivityDto'>) =>
  unwrap(api.PATCH('/api/v1/promo-activities/{id}', { ...path(id), body }));
export const deleteActivity = (id: string) =>
  unwrap(api.DELETE('/api/v1/promo-activities/{id}', path(id)));
export const createIdea = (body: ApiSchema<'IdeaInputDto'>) =>
  unwrap(api.POST('/api/v1/content-ideas', { body }));
export const updateIdea = (id: string, body: ApiSchema<'UpdateIdeaDto'>) =>
  unwrap(api.PATCH('/api/v1/content-ideas/{id}', { ...path(id), body }));
export const deleteIdea = (id: string) =>
  unwrap(api.DELETE('/api/v1/content-ideas/{id}', path(id)));
export const createContent = (body: ApiSchema<'ContentInputDto'>) =>
  unwrap(api.POST('/api/v1/content-schedules', { body }));
export const updateContent = (id: string, body: ApiSchema<'UpdateContentDto'>) =>
  unwrap(api.PATCH('/api/v1/content-schedules/{id}', { ...path(id), body }));
export const deleteContent = (id: string) =>
  unwrap(api.DELETE('/api/v1/content-schedules/{id}', path(id)));
export const createPlatform = (body: ApiSchema<'PlatformInputDto'>) =>
  unwrap(api.POST('/api/v1/content-platforms', { body }));
export const updatePlatform = (id: string, body: ApiSchema<'UpdatePlatformDto'>) =>
  unwrap(api.PATCH('/api/v1/content-platforms/{id}', { ...path(id), body }));
