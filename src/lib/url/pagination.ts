import { PAGINATION } from '@/lib/api';

// `type`, bukan `interface`: agar bisa langsung dipakai sebagai parameter query key.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PaginationParams = {
  page: number;
  limit: number;
};

/** Bilangan bulat positif dari query string; selain itu `null`. */
function positiveInteger(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return number >= 1 ? number : null;
}

/**
 * `page` dan `limit` dari URL, dinormalisasi agar selalu diterima API: nilai tidak valid
 * menjadi default, nilai di atas batas dipangkas ke batas.
 */
export function parsePaginationParams(search: Pick<URLSearchParams, 'get'>): PaginationParams {
  const page = positiveInteger(search.get('page')) ?? PAGINATION.defaultPage;
  const limit = positiveInteger(search.get('limit')) ?? PAGINATION.defaultLimit;
  return {
    page: Math.min(page, PAGINATION.maxPage),
    limit: Math.min(limit, PAGINATION.maxLimit),
  };
}

/** Query string baru dengan `page`/`limit` diganti; parameter lain dipertahankan. */
export function withPaginationParams(current: string, { page, limit }: PaginationParams): string {
  const next = new URLSearchParams(current);
  if (page === PAGINATION.defaultPage) next.delete('page');
  else next.set('page', String(page));
  if (limit === PAGINATION.defaultLimit) next.delete('limit');
  else next.set('limit', String(limit));
  const query = next.toString();
  return query ? `?${query}` : '';
}
