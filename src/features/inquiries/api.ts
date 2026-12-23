import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Inquiry = ApiSchema<'InquiryDto'>;
export type InquiryStatus = Inquiry['status'];
export const INQUIRY_STATUSES: InquiryStatus[] = [
  'Baru',
  'Ditindaklanjuti',
  'Menunggu DP',
  'Dikonversi',
  'Ditutup',
];
export const inquiryKeys = createQueryKeys('inquiries');

export interface InquiryFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: InquiryStatus;
  clientId?: string;
}

export const inquiryListQuery = (params: InquiryFilter) =>
  queryOptions({
    queryKey: inquiryKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/inquiries', { params: { query: params }, signal })),
  });

export const inquiryQuery = (id: string) =>
  queryOptions({
    queryKey: inquiryKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/inquiries/{id}', { params: { path: { id } }, signal })),
  });

/** Versi paket yang berlaku (hanya Published), sebagai pilihan. */
export const packageOptionsQuery = queryOptions({
  queryKey: ['packages', 'list', 'options', 'published'],
  queryFn: async ({ signal }) => {
    const page = await unwrap(
      api.GET('/api/v1/packages', {
        params: { query: { limit: PAGINATION.maxLimit, publishedOnly: true } },
        signal,
      }),
    );
    return page.items.flatMap((item) =>
      item.currentVersion ? [{ value: item.currentVersion.id, label: item.name }] : [],
    );
  },
});

export const inquiryHandlersQuery = queryOptions({
  queryKey: ['inquiries', 'handlers'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/inquiries/handlers', { signal })),
});

export const createInquiry = (body: ApiSchema<'CreateInquiryDto'>) =>
  unwrap(api.POST('/api/v1/inquiries', { body }));
export const updateInquiry = (id: string, body: ApiSchema<'UpdateInquiryDto'>) =>
  unwrap(api.PATCH('/api/v1/inquiries/{id}', { params: { path: { id } }, body }));
export const changeInquiryStatus = (id: string, body: ApiSchema<'ChangeInquiryStatusDto'>) =>
  unwrap(api.POST('/api/v1/inquiries/{id}/status', { params: { path: { id } }, body }));
export const reassignInquiry = (id: string, body: ApiSchema<'ReassignPicDto'>) =>
  unwrap(api.POST('/api/v1/inquiries/{id}/reassign', { params: { path: { id } }, body }));
export const archiveInquiry = (id: string) =>
  unwrap(api.POST('/api/v1/inquiries/{id}/archive', { params: { path: { id } } }));
