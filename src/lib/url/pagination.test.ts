import { describe, expect, it } from 'vitest';

import { parsePaginationParams, withPaginationParams } from './pagination';

const parse = (query: string) => parsePaginationParams(new URLSearchParams(query));

describe('pagination di URL', () => {
  it.each([
    ['', 1, 20],
    ['page=3&limit=50', 3, 50],
    ['page=0&limit=-1', 1, 20],
    ['page=abc&limit=1.5', 1, 20],
    ['page=99999999&limit=500', 1_000_000, 100],
  ])('menormalisasi "%s"', (query, page, limit) => {
    expect(parse(query)).toEqual({ page, limit });
  });

  it('membuang nilai default dan mempertahankan parameter lain', () => {
    expect(withPaginationParams('?q=a&page=2&limit=50', { page: 1, limit: 20 })).toBe('?q=a');
    expect(withPaginationParams('', { page: 2, limit: 10 })).toBe('?page=2&limit=10');
    expect(withPaginationParams('?page=2', { page: 1, limit: 20 })).toBe('');
  });
});
