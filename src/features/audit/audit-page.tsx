'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { Details } from '@/components/common/details';
import {
  DateFilter,
  FilterBar,
  SearchFilter,
  SelectFilter,
  toOptions,
} from '@/components/common/filters';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

type Entry = ApiSchema<'AuditEntryDto'>;

interface Filter {
  search?: string;
  action?: string;
  objectType?: string;
  from?: string;
  to?: string;
}

const optionsQuery = queryOptions({
  queryKey: ['audit-logs', 'options'],
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/audit-logs/options', { signal })),
});

const listQuery = (params: Filter & { page: number; limit: number }) =>
  queryOptions({
    queryKey: ['audit-logs', 'list', { ...params }],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/audit-logs', { params: { query: params }, signal })),
  });

const entryQuery = (id: string) =>
  queryOptions({
    queryKey: ['audit-logs', 'detail', id],
    // ID berurutan dikirim sebagai teks; OpenAPI menulis parameternya sebagai angka.
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/audit-logs/{id}', {
          params: { path: { id: id as unknown as number } },
          signal,
        }),
      ),
  });

const column = createDataColumns<Entry>();

function EntryDetail({ id }: { id: string }) {
  const entry = useQuery(entryQuery(id));
  return (
    <QueryState query={entry}>
      {(data) => (
        <div className="flex flex-col gap-3">
          <Details
            items={[
              ['Pelaku', data.actor?.fullName],
              ['Waktu', formatDateTime(data.at)],
              ['Aksi', data.action],
              ['Objek', data.objectType],
              ['Alasan', data.reason],
              ['ID permintaan', data.requestId],
            ]}
          />
          {(['before', 'after'] as const).map((key) =>
            data[key] ? (
              <div key={key}>
                <h3 className="text-sm font-medium">{key === 'before' ? 'Sebelum' : 'Sesudah'}</h3>
                <pre className="overflow-x-auto rounded-md border bg-card p-2 text-xs">
                  {JSON.stringify(data[key], null, 2)}
                </pre>
              </div>
            ) : null,
          )}
        </div>
      )}
    </QueryState>
  );
}

function useAuditFilter(): Filter {
  const { get } = useFilterParams();
  const search = get('search').trim();
  const action = get('aksi');
  const objectType = get('objek');
  const from = get('dari');
  const to = get('sampai');
  return {
    ...(search ? { search } : {}),
    ...(action ? { action } : {}),
    ...(objectType ? { objectType } : {}),
    ...(from ? { from: `${from}T00:00:00+07:00` } : {}),
    ...(to ? { to: `${to}T23:59:59+07:00` } : {}),
  };
}

function AuditTable({ onOpen }: { onOpen: (id: string) => void }) {
  const filter = useAuditFilter();
  const options = useQuery(optionsQuery);
  const canExport = useCan('audit_log', 'X');
  const columns = column.columns([
    column.accessor('at', { header: 'Waktu', cell: (info) => formatDateTime(info.getValue()) }),
    column.display({
      id: 'actor',
      header: 'Pelaku',
      cell: (info) => info.row.original.actor?.fullName ?? 'Sistem',
    }),
    column.accessor('action', { header: 'Aksi' }),
    column.accessor('objectType', { header: 'Objek' }),
    column.display({
      id: 'detail',
      header: 'Rincian',
      meta: { align: 'right' },
      cell: (info) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onOpen(info.row.original.id);
          }}
        >
          Lihat
        </Button>
      ),
    }),
  ]);
  const exportQuery = new URLSearchParams({ ...filter }).toString();

  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari" />
        <SelectFilter label="Aksi" name="aksi" options={toOptions(options.data?.actions ?? [])} />
        <SelectFilter
          label="Objek"
          name="objek"
          options={toOptions(options.data?.objectTypes ?? [])}
        />
        <DateFilter label="Dari tanggal" name="dari" />
        <DateFilter label="Sampai tanggal" name="sampai" />
        {canExport ? (
          <Button asChild variant="outline">
            <a href={`/api/v1/audit-logs/export${exportQuery ? `?${exportQuery}` : ''}`} download>
              Ekspor CSV
            </a>
          </Button>
        ) : null}
      </FilterBar>
      <DataTable
        label="Audit log"
        columns={columns}
        getRowId={(row) => row.id}
        query={(params) => listQuery({ ...params, ...filter })}
      />
    </>
  );
}

export function AuditPage() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <RequirePermission module="audit_log">
      <PageHeader title="Audit Log" description="Catatan perubahan. Hanya bisa dibaca." />
      <Suspense>
        <AuditTable onOpen={setOpen} />
      </Suspense>
      <Dialog
        open={open !== null}
        onOpenChange={(value) => {
          if (!value) setOpen(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Rincian catatan</DialogTitle>
            <DialogDescription className="sr-only">Isi sebelum dan sesudah</DialogDescription>
          </DialogHeader>
          {open ? <EntryDetail id={open} /> : null}
        </DialogContent>
      </Dialog>
    </RequirePermission>
  );
}
