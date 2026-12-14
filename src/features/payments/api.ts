import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Payment = ApiSchema<'PaymentDto'>;
export type PaymentStatus = Payment['status'];
export type PaymentKind = Payment['kind'];
export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Dicatat',
  'Tervalidasi',
  'Perlu Koreksi',
  'Dibatalkan',
];
export const PAYMENT_KINDS: PaymentKind[] = ['DP', 'pelunasan', 'sebagian', 'refund'];
export const paymentKeys = createQueryKeys('payments');

export interface PaymentFilter {
  page?: number;
  limit?: number;
  status?: PaymentStatus;
  kind?: PaymentKind;
  invoiceId?: string;
}

export const paymentListQuery = (params: PaymentFilter) =>
  queryOptions({
    queryKey: paymentKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/payments', { params: { query: params }, signal })),
  });

export const paymentQuery = (id: string) =>
  queryOptions({
    queryKey: paymentKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/payments/{id}', { params: { path: { id } }, signal })),
  });

export const methodOptionsQuery = queryOptions({
  queryKey: ['payment-methods', 'list'],
  queryFn: async ({ signal }) => {
    const methods = await unwrap(api.GET('/api/v1/payment-methods', { signal }));
    return methods.map((item) => ({ value: item.id, label: item.name }));
  },
});

export const createPayment = (invoiceId: string, body: ApiSchema<'CreatePaymentDto'>) =>
  unwrap(api.POST('/api/v1/invoices/{id}/payments', { params: { path: { id: invoiceId } }, body }));
export const createRefund = (id: string, body: ApiSchema<'CreateRefundDto'>) =>
  unwrap(api.POST('/api/v1/payments/{id}/refunds', { params: { path: { id } }, body }));
export const updatePayment = (id: string, body: ApiSchema<'UpdatePaymentDto'>) =>
  unwrap(api.PATCH('/api/v1/payments/{id}', { params: { path: { id } }, body }));
export const verifyPayment = (id: string, updatedAt: string) =>
  unwrap(
    api.POST('/api/v1/payments/{id}/verify', { params: { path: { id } }, body: { updatedAt } }),
  );
export const requestPaymentCorrection = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/payments/{id}/request-correction', {
      params: { path: { id } },
      body: { reason },
    }),
  );
export const cancelPayment = (id: string, reason: string) =>
  unwrap(api.POST('/api/v1/payments/{id}/cancel', { params: { path: { id } }, body: { reason } }));
