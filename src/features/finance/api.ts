import { queryOptions } from '@tanstack/react-query';

import type { LookupSource } from '@/components/common/form/fields';
import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Transaction = ApiSchema<'TransactionDto'>;
export type TransactionKind = Transaction['kind'];
export type TransactionStatus = Transaction['status'];
export type Category = ApiSchema<'CategoryDto'>;

export const TRANSACTION_KINDS: TransactionKind[] = [
  'DP',
  'pelunasan',
  'sebagian',
  'refund',
  'honor',
  'vendor',
  'operasional',
];
export const TRANSACTION_STATUSES: TransactionStatus[] = [
  'Dicatat',
  'Tervalidasi',
  'Perlu Koreksi',
  'Dibatalkan',
];

export const transactionKeys = createQueryKeys('transactions');
export const categoryKeys = createQueryKeys('transaction-categories');
export const recapKeys = createQueryKeys('honor-recap');
export const reportKeys = createQueryKeys('financial-report');

export const transactionListQuery = (params: {
  page: number;
  limit: number;
  from?: string;
  to?: string;
  direction?: 'masuk' | 'keluar';
  kind?: TransactionKind;
  status?: TransactionStatus;
  categoryId?: string;
  eventId?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: transactionKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/transactions', { params: { query: params }, signal })),
  });

const path = (id: string) => ({ params: { path: { id } } });

export const transactionQuery = (id: string) =>
  queryOptions({
    queryKey: transactionKeys.detail(id),
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/transactions/{id}', { ...path(id), signal })),
  });
export const categoriesQuery = queryOptions({
  queryKey: categoryKeys.all,
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/transaction-categories', { signal })),
});
export const payeesQuery = queryOptions({
  queryKey: ['honor-payees'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/honor-payees', { signal })),
});
export const recapListQuery = (params: {
  page: number;
  limit: number;
  from?: string;
  to?: string;
  search?: string;
}) =>
  queryOptions({
    queryKey: recapKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/honor-recap', { params: { query: params }, signal })),
  });
export const recapQuery = (eventId: string) =>
  queryOptions({
    queryKey: recapKeys.detail(eventId),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/honor-recap/{eventId}', { params: { path: { eventId } }, signal })),
  });
export interface ReportFilterParams {
  from?: string;
  to?: string;
  categoryId?: string;
  bookingId?: string;
  eventId?: string;
}

export type FinancialReport = ApiSchema<'FinancialReportDto'>;

export const reportQuery = (params: ReportFilterParams) =>
  queryOptions({
    queryKey: reportKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/reports/financial', { params: { query: params }, signal })),
  });

export const reportEventsQuery = queryOptions({
  queryKey: ['events', 'list', 'financial-report-filter'],
  queryFn: ({ signal }) =>
    unwrap(
      api.GET('/api/v1/events', { params: { query: { limit: PAGINATION.maxLimit } }, signal }),
    ),
});

export const eventLookup: LookupSource = {
  key: ['events', 'list', 'finance'],
  load: async (search, signal) => {
    const page = await unwrap(
      api.GET('/api/v1/events', {
        params: { query: { limit: PAGINATION.maxLimit, ...(search ? { search } : {}) } },
        signal,
      }),
    );
    return page.items.map((item) => ({
      value: item.eventId,
      label: `${item.title} (${item.bookingCode})`,
    }));
  },
};

export const createTransaction = (body: ApiSchema<'CreateTransactionDto'>) =>
  unwrap(api.POST('/api/v1/transactions', { body }));
export const updateTransaction = (id: string, body: ApiSchema<'UpdateTransactionDto'>) =>
  unwrap(api.PATCH('/api/v1/transactions/{id}', { ...path(id), body }));
export const verifyTransaction = (id: string, updatedAt: string) =>
  unwrap(api.POST('/api/v1/transactions/{id}/verify', { ...path(id), body: { updatedAt } }));
export const requestTransactionCorrection = (id: string, reason: string) =>
  unwrap(
    api.POST('/api/v1/transactions/{id}/request-correction', { ...path(id), body: { reason } }),
  );
export const cancelTransaction = (id: string, reason: string) =>
  unwrap(api.POST('/api/v1/transactions/{id}/cancel', { ...path(id), body: { reason } }));
export const uploadProof = (id: string, file: File) =>
  unwrap(
    api.POST('/api/v1/transactions/{id}/proof', {
      ...path(id),
      // Tipe OpenAPI menulis berkas sebagai string; yang dikirim adalah FormData.
      body: { file: file as unknown as string },
      bodySerializer: () => {
        const form = new FormData();
        form.append('file', file);
        return form;
      },
    }),
  );
export const createCategory = (body: ApiSchema<'CategoryInputDto'>) =>
  unwrap(api.POST('/api/v1/transaction-categories', { body }));
export const updateCategory = (id: string, body: ApiSchema<'UpdateCategoryDto'>) =>
  unwrap(api.PATCH('/api/v1/transaction-categories/{id}', { ...path(id), body }));

export const proofUrl = (id: string) => `/api/v1/transactions/${encodeURIComponent(id)}/proof`;
export const reportExportUrl = (params: ReportFilterParams) => {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0,
  );
  const query = new URLSearchParams(entries).toString();
  return `/api/v1/reports/financial/export${query ? `?${query}` : ''}`;
};
