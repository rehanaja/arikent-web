import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Invoice = ApiSchema<'InvoiceDto'>;
export type InvoiceVersion = ApiSchema<'InvoiceVersionDto'>;
export const invoiceKeys = createQueryKeys('invoices');

export interface InvoiceFilter {
  page?: number;
  limit?: number;
  search?: string;
  bookingId?: string;
}

export const invoiceListQuery = (params: InvoiceFilter) =>
  queryOptions({
    queryKey: invoiceKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/invoices', { params: { query: params }, signal })),
  });

export const invoiceQuery = (id: string) =>
  queryOptions({
    queryKey: invoiceKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/invoices/{id}', { params: { path: { id } }, signal })),
  });

export const paymentSummaryQuery = (id: string) =>
  queryOptions({
    queryKey: [...invoiceKeys.detail(id), 'summary'],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/invoices/{id}/payment-summary', { params: { path: { id } }, signal }),
      ),
  });

export const createInvoice = (bookingId: string, body: ApiSchema<'InvoiceDraftInputDto'>) =>
  unwrap(
    api.POST('/api/v1/bookings/{bookingId}/invoices', { params: { path: { bookingId } }, body }),
  );
export const updateDraft = (id: string, body: ApiSchema<'InvoiceDraftInputDto'>) =>
  unwrap(api.PATCH('/api/v1/invoices/{id}/draft', { params: { path: { id } }, body }));
export const issueInvoice = (id: string) =>
  unwrap(api.POST('/api/v1/invoices/{id}/issue', { params: { path: { id } } }));
export const reviseInvoice = (id: string, body: ApiSchema<'RevisionInputDto'>) =>
  unwrap(api.POST('/api/v1/invoices/{id}/revisions', { params: { path: { id } }, body }));
export const voidInvoice = (id: string, reason: string) =>
  unwrap(api.POST('/api/v1/invoices/{id}/void', { params: { path: { id } }, body: { reason } }));
export const invoicePdfUrl = (id: string) => `/api/v1/invoices/${encodeURIComponent(id)}/pdf`;
