import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Quotation = ApiSchema<'QuotationDto'>;
export type QuotationVersion = ApiSchema<'QuotationVersionDto'>;
export type QuotationItem = ApiSchema<'QuotationItemDto'>;
export type DiscountPolicy = ApiSchema<'DiscountPolicyDto'>;

export const quotationKeys = createQueryKeys('quotations');

export const discountPolicyQuery = queryOptions({
  queryKey: ['quotations', 'discount-policy'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/quotations/discount-policy', { signal })),
  meta: { errorToast: false },
});

export const inquiryQuotationsQuery = (inquiryId: string) =>
  queryOptions({
    queryKey: quotationKeys.list({ inquiryId }),
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/inquiries/{inquiryId}/quotations', {
          params: { path: { inquiryId } },
          signal,
        }),
      ),
  });

export const createQuotation = (inquiryId: string, body: ApiSchema<'QuotationInputDto'>) =>
  unwrap(
    api.POST('/api/v1/inquiries/{inquiryId}/quotations', {
      params: { path: { inquiryId } },
      body,
    }),
  );

export const createQuotationVersion = (id: string, body: ApiSchema<'QuotationInputDto'>) =>
  unwrap(
    api.POST('/api/v1/quotations/{id}/versions', {
      params: { path: { id } },
      body,
    }),
  );

export const approveQuotationDiscount = (
  id: string,
  body: ApiSchema<'ApproveQuotationDiscountDto'>,
) =>
  unwrap(
    api.POST('/api/v1/quotations/{id}/approve-discount', {
      params: { path: { id } },
      body,
    }),
  );

export const sendQuotation = (id: string) =>
  unwrap(api.POST('/api/v1/quotations/{id}/send', { params: { path: { id } } }));

export const acceptQuotation = (id: string) =>
  unwrap(api.POST('/api/v1/quotations/{id}/accept', { params: { path: { id } } }));

export const cancelQuotation = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/quotations/{id}/cancel', {
      params: { path: { id } },
      body: { reason },
    }),
  );
