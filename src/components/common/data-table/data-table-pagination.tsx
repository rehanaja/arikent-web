'use client';

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PAGINATION, type PaginationMeta } from '@/lib/api';
import type { PaginationParams } from '@/lib/url/pagination';

import { pageNumbers } from './page-numbers';

const PAGE_SIZES = [10, 20, 50, PAGINATION.maxLimit];

interface DataTablePaginationProps {
  /** Metadata baris yang sedang tampil. */
  meta: PaginationMeta;
  /** Halaman yang diminta (URL); bisa mendahului `meta.page` saat masih memuat. */
  page: number;
  onChange: (params: PaginationParams) => void;
}

/** "Data/Pagination" di Figma: nomor halaman di layar lebar, "Halaman x dari y" di ponsel. */
export function DataTablePagination({ meta, page, onChange }: DataTablePaginationProps) {
  const { limit, total, totalPages } = meta;
  const first = (meta.page - 1) * limit + 1;
  const last = Math.min(meta.page * limit, total);
  // Ukuran dari URL yang tidak ada di daftar tetap harus bisa ditampilkan.
  const sizes = PAGE_SIZES.includes(limit)
    ? PAGE_SIZES
    : [...PAGE_SIZES, limit].sort((a, b) => a - b);
  // `aria-disabled`, bukan `disabled`: fokus keyboard tidak hilang di halaman pertama/terakhir.
  const goTo = (next: number) => {
    if (next >= 1 && next <= totalPages) onChange({ page: next, limit });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 border-t p-3">
      <p role="status" className="flex-1 text-xs text-muted-foreground">
        <span className="hidden sm:inline">
          {first}–{last} dari {total} data
        </span>
        <span className="sm:hidden">
          Halaman {meta.page} dari {totalPages}
        </span>
      </p>

      <Select
        value={String(limit)}
        onValueChange={(value) => {
          onChange({ page: PAGINATION.defaultPage, limit: Number(value) });
        }}
      >
        <SelectTrigger aria-label="Jumlah baris per halaman">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sizes.map((size) => (
            <SelectItem key={size} value={String(size)}>
              {size} baris
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <nav aria-label="Halaman" className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Halaman sebelumnya"
          aria-disabled={page <= 1}
          className="aria-disabled:opacity-45"
          onClick={() => {
            goTo(page - 1);
          }}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <ul className="hidden items-center gap-1 sm:flex">
          {pageNumbers(page, totalPages).map((item, index) => (
            <li key={item === 'gap' ? `gap-${String(index)}` : item}>
              {item === 'gap' ? (
                <span aria-hidden="true" className="px-1 text-muted-foreground">
                  …
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Halaman ${String(item)}`}
                  aria-current={item === page ? 'page' : undefined}
                  className="w-auto min-w-8 px-2 aria-[current=page]:bg-selected aria-[current=page]:text-primary"
                  onClick={() => {
                    goTo(item);
                  }}
                >
                  {item}
                </Button>
              )}
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Halaman berikutnya"
          aria-disabled={page >= totalPages}
          className="aria-disabled:opacity-45"
          onClick={() => {
            goTo(page + 1);
          }}
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </nav>
    </div>
  );
}
