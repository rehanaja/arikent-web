import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type DownPayment = ApiSchema<'DownPaymentDto'>;
export type DownPaymentStatus = DownPayment['status'];
export const DOWN_PAYMENT_STATUSES: DownPaymentStatus[] = [
  'Dicatat',
  'Tervalidasi',
  'Perlu Koreksi',
  'Dibatalkan',
];
export const downPaymentKeys = createQueryKeys('down-payments');

export interface DownPaymentFilter {
  page?: number;
  limit?: number;
  status?: DownPaymentStatus;
  inquiryId?: string;
}

export const downPaymentListQuery = (params: DownPaymentFilter) =>
  queryOptions({
    queryKey: downPaymentKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/down-payments', { params: { query: params }, signal })),
  });

export const downPaymentQuery = (id: string) =>
  queryOptions({
    queryKey: downPaymentKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/down-payments/{id}', { params: { path: { id } }, signal })),
  });

export const paymentMethodOptionsQuery = queryOptions({
  queryKey: ['payment-methods', 'list'],
  queryFn: async ({ signal }) => {
    const methods = await unwrap(api.GET('/api/v1/payment-methods', { signal }));
    return methods.map((item) => ({ value: item.id, label: item.name }));
  },
});

export const createDownPayment = (inquiryId: string, body: ApiSchema<'CreateDownPaymentDto'>) =>
  unwrap(
    api.POST('/api/v1/inquiries/{inquiryId}/down-payments', {
      params: { path: { inquiryId } },
      body,
    }),
  );
export const updateDownPayment = (id: string, body: ApiSchema<'UpdateDownPaymentDto'>) =>
  unwrap(api.PATCH('/api/v1/down-payments/{id}', { params: { path: { id } }, body }));
export const verifyDownPayment = (id: string, updatedAt: string) =>
  unwrap(
    api.POST('/api/v1/down-payments/{id}/verify', {
      params: { path: { id } },
      body: { updatedAt },
    }),
  );
export const requestDownPaymentCorrection = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/down-payments/{id}/request-correction', {
      params: { path: { id } },
      body: { reason },
    }),
  );
export const cancelDownPayment = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/down-payments/{id}/cancel', { params: { path: { id } }, body: { reason } }),
  );
