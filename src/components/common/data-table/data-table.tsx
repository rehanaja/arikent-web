'use client';

import {
  keepPreviousData,
  type QueryKey,
  useQuery,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { type RowData, useTable } from '@tanstack/react-table';
import { CircleAlertIcon, type LucideIcon, SearchIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { isApiError, PAGINATION, type PaginatedResponse } from '@/lib/api';
import type { PaginationParams } from '@/lib/url/pagination';
import { usePaginationParams } from '@/lib/url/use-pagination-params';
import { cn } from '@/lib/utils';

import { type DataTableColumn, dataTableFeatures } from './columns';
import { DataTablePagination } from './data-table-pagination';

const SKELETON_ROWS = 5;

interface DataTableProps<TRow extends RowData, TKey extends QueryKey> {
  /** Nama tabel untuk pembaca layar, mis. "Daftar klien". */
  label: string;
  columns: DataTableColumn<TRow>[];
  /** Query satu halaman; `page`/`limit` berasal dari URL. */
  query: (
    params: PaginationParams,
  ) => UseQueryOptions<PaginatedResponse<TRow>, Error, PaginatedResponse<TRow>, TKey>;
  getRowId: (row: TRow) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

/** Keadaan kosong/gagal di bawah judul kolom ("Data/Table" di Figma). */
function TableNotice({
  icon: Icon,
  tone,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  tone?: 'error';
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className="flex flex-col items-start gap-2 p-4"
    >
      <Icon
        className={cn('size-6', tone === 'error' ? 'text-destructive' : 'text-muted-foreground')}
        aria-hidden="true"
      />
      <p className="text-base font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
      {action}
    </div>
  );
}

/**
 * Tabel daftar dengan pagination server-side. Halaman baru cukup menyediakan kolom dan
 * query (lihat docs/ui.md). Harus berada di dalam `<Suspense>`.
 */
export function DataTable<TRow extends RowData, TKey extends QueryKey>({
  label,
  columns,
  query,
  getRowId,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data yang ditambahkan akan tampil di sini.',
}: DataTableProps<TRow, TKey>) {
  const { page, limit, setParams } = usePaginationParams();
  const options = query({ page, limit });
  const { data, error, isError, isPending, isFetching, isPlaceholderData, refetch } = useQuery({
    ...options,
    placeholderData: keepPreviousData,
    // Kegagalan ditampilkan di tabel ini, bukan lewat toast global.
    meta: { ...options.meta, errorToast: false },
  });

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: data?.items ?? [],
    getRowId,
  });
  const rows = table.getRowModel().rows;
  const outOfRange = data?.items.length === 0 && data.meta.total > 0;
  const alignment = (align: 'right' | undefined) => (align === 'right' ? 'text-right' : undefined);

  return (
    <div
      aria-busy={isFetching}
      className="overflow-hidden rounded-xl border bg-card [&>[data-slot=table-container]]:rounded-none [&>[data-slot=table-container]]:border-0"
    >
      <Table aria-label={label} className={cn(isPlaceholderData && 'opacity-60')}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={alignment(header.column.columnDef.meta?.align)}
                >
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {isPending
            ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <TableRow key={index}>
                  {table.getAllLeafColumns().map((column) => (
                    <TableCell key={column.id}>
                      <Skeleton className="h-3 w-full min-w-16" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={alignment(cell.column.columnDef.meta?.align)}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>

      {isPending ? (
        <p role="status" className="sr-only">
          Memuat data…
        </p>
      ) : null}

      {isError ? (
        <TableNotice
          icon={CircleAlertIcon}
          tone="error"
          title="Data tidak bisa dimuat"
          description={
            <>
              {isApiError(error) ? error.message : 'Terjadi kesalahan yang tidak terduga.'}
              {isApiError(error) && error.requestId ? (
                <span className="block">ID permintaan: {error.requestId}</span>
              ) : null}
            </>
          }
          action={
            <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : null}

      {data?.meta.total === 0 ? (
        <TableNotice icon={SearchIcon} title={emptyTitle} description={emptyDescription} />
      ) : null}

      {outOfRange && !isPlaceholderData ? (
        <TableNotice
          icon={SearchIcon}
          title="Halaman ini kosong"
          description={`Hanya ada ${String(data.meta.totalPages)} halaman.`}
          action={
            <Button
              variant="outline"
              onClick={() => {
                setParams({ page: PAGINATION.defaultPage, limit });
              }}
            >
              Ke halaman pertama
            </Button>
          }
        />
      ) : null}

      {data?.items.length ? (
        <DataTablePagination meta={data.meta} page={page} onChange={setParams} />
      ) : null}
    </div>
  );
}
