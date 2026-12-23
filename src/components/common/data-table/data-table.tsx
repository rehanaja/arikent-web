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
    <div aria-busy={isFetching} className="flex flex-col gap-3">
      {/* Desktop (≥ md): tabel solid (Figma "Data/Table"). */}
      <div
        className={cn(
          'hidden overflow-hidden rounded-xl border bg-card md:block [&>[data-slot=table-container]]:rounded-none [&>[data-slot=table-container]]:border-0',
          Boolean(data?.items.length) && 'md:rounded-b-none',
        )}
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
      </div>

      {/* Mobile (< md): daftar kartu kaca (Figma "Mobile/List item" 125:321). */}
      {isPending || rows.length > 0 ? (
        <div
          className={cn(
            'overflow-hidden rounded-2xl glass-panel px-4 md:hidden',
            isPlaceholderData && 'opacity-60',
          )}
        >
          {isPending ? (
            <div className="divide-y divide-border">
              {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <div key={index} className="flex flex-col gap-2 py-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : (
            <ul aria-label={label} className="divide-y divide-border">
              {rows.map((row) => {
                const cells = row.getAllCells();
                const actionCell = cells.find((cell) => cell.column.id === 'actions');
                const dataCells = cells.filter((cell) => cell.column.id !== 'actions');
                const primary = dataCells[0];
                const secondary = dataCells.slice(1);
                return (
                  <li key={row.id} className="flex flex-col gap-1.5 py-3">
                    {primary ? (
                      <div className="text-sm leading-5 font-medium text-foreground">
                        <table.FlexRender cell={primary} />
                      </div>
                    ) : null}
                    {secondary.length > 0 ? (
                      <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-muted-foreground">
                        {secondary.map((cell) => {
                          const header =
                            typeof cell.column.columnDef.header === 'string'
                              ? cell.column.columnDef.header
                              : null;
                          return (
                            <div key={cell.id} className="inline-flex items-center gap-1">
                              {header ? (
                                <dt className="text-muted-foreground/80">{header}:</dt>
                              ) : null}
                              <dd className="text-foreground/90">
                                <table.FlexRender cell={cell} />
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    ) : null}
                    {actionCell ? (
                      <div className="pt-1">
                        <table.FlexRender cell={actionCell} />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {isPending ? (
        <p role="status" className="sr-only">
          Memuat data…
        </p>
      ) : null}

      {isError ? (
        <div className="overflow-hidden rounded-xl border bg-card">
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
        </div>
      ) : null}

      {data?.meta.total === 0 ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <TableNotice icon={SearchIcon} title={emptyTitle} description={emptyDescription} />
        </div>
      ) : null}

      {outOfRange && !isPlaceholderData ? (
        <div className="overflow-hidden rounded-xl border bg-card">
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
        </div>
      ) : null}

      {data?.items.length ? (
        <div className="overflow-hidden rounded-xl border bg-card md:-mt-3 md:rounded-t-none md:border-t-0">
          <DataTablePagination meta={data.meta} page={page} onChange={setParams} />
        </div>
      ) : null}
    </div>
  );
}
