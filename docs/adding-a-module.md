# Menambah modul baru

Contoh: modul **Clients** (`/clients`) berisi daftar dan form tambah. Konvensi yang dipakai ada di
[coding-standards.md](coding-standards.md). Ganti `clients`/`Client` dengan nama modul Anda.

## 1. Perbarui tipe API

Endpoint modul harus sudah ada di `openapi.json` arikent-api.

```sh
git -C ../arikent-api fetch origin
pnpm api:types --git origin/main
```

Lihat [api-client.md](api-client.md).

## 2. Query key dan query

```ts
// src/features/clients/api.ts
import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';
import type { PaginationParams } from '@/lib/url/pagination';

export type Client = ApiSchema<'ClientDto'>;
export type NewClient = ApiSchema<'CreateClientDto'>;

export const clientKeys = createQueryKeys('clients');

export const clientListQuery = (params: PaginationParams) =>
  queryOptions({
    queryKey: clientKeys.list(params),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/clients', { params: { query: params }, signal })),
  });

export const createClient = (body: NewClient) => unwrap(api.POST('/api/v1/clients', { body }));
```

## 3. Komponen

Tabel memakai `DataTable` ([ui.md](ui.md#datatable)):

```tsx
// src/features/clients/client-table.tsx
'use client';

import { createDataColumns, DataTable } from '@/components/common/data-table';

import { type Client, clientListQuery } from './api';

const column = createDataColumns<Client>();
// Di luar komponen agar referensinya stabil.
const columns = column.columns([
  column.accessor('code', { header: 'Kode' }),
  column.accessor('name', { header: 'Nama' }),
  column.accessor('waNumber', { header: 'WhatsApp' }),
]);

export function ClientTable() {
  return (
    <DataTable
      label="Daftar klien"
      columns={columns}
      getRowId={(client) => client.id}
      query={clientListQuery}
    />
  );
}
```

Form memakai pola di [forms.md](forms.md):

```tsx
// src/features/clients/client-form.tsx
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { FieldGroup } from '@/components/ui/field';
import { applyServerErrors } from '@/lib/form';

import { clientKeys, createClient } from './api';

const schema = z.object({
  name: z.string().trim().min(1),
  waNumber: z.string().trim().min(1),
});

type Values = z.infer<typeof schema>;

export function ClientForm() {
  const queryClient = useQueryClient();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', waNumber: '' },
  });
  // Error ditampilkan di form, jadi toast global dimatikan.
  const save = useMutation({
    mutationFn: createClient,
    meta: { errorToast: false },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientKeys.lists() }),
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(values);
      form.reset();
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)}>
      <FieldGroup>
        <FormInput control={form.control} name="name" label="Nama" />
        <FormInput control={form.control} name="waNumber" label="Nomor WhatsApp" />
        <FormRootError control={form.control} />
        <SubmitButton control={form.control}>Simpan</SubmitButton>
      </FieldGroup>
    </form>
  );
}
```

## 4. Halaman fitur

Gabungkan hak akses, judul, dan isi. `<Suspense>` wajib karena tabel membaca URL.

```tsx
// src/features/clients/clients-page.tsx
'use client';

import { Suspense } from 'react';

import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { Can } from '@/lib/auth';

import { ClientForm } from './client-form';
import { ClientTable } from './client-table';

export function ClientsPage() {
  return (
    <RequirePermission module="crm_clients">
      <div className="flex flex-col gap-4">
        <PageHeader title="Clients" description="Daftar klien." />
        <Can module="crm_clients" action="C">
          <div className="rounded-xl glass-panel p-4">
            <ClientForm />
          </div>
        </Can>
        <Suspense>
          <ClientTable />
        </Suspense>
      </div>
    </RequirePermission>
  );
}
```

```ts
// src/features/clients/index.ts
export { ClientsPage } from './clients-page';
```

## 5. Route

File di `app/` hanya menyambungkan route ke fitur:

```tsx
// src/app/(app)/clients/page.tsx
import type { Metadata } from 'next';

import { ClientsPage } from '@/features/clients';

export const metadata: Metadata = { title: 'Clients' };

export default function Page() {
  return <ClientsPage />;
}
```

## 6. Menu

Di `src/config/navigation.ts`, isi `href` pada item yang sudah ada:

```ts
{ label: 'Clients', module: 'crm_clients', icon: ContactIcon, href: '/clients' },
```

Judul header, breadcrumb, dan penyaringan menurut hak mengikuti daftar ini. Modul hak akses baru
ditambahkan dulu ke `MODULE_KEYS` di `src/lib/auth/permissions.ts`.

## 7. Test

```tsx
// src/features/clients/clients-page.test.tsx
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { renderWithProviders, testSession } from '@/test/render';
import { server } from '@/test/server';

import { ClientsPage } from '.';

const client = { id: '1', code: 'CL-0001', name: 'Budi', waNumber: '0812' };

describe('halaman Clients', () => {
  it('menampilkan daftar, tanpa form bagi yang tidak boleh menambah', async () => {
    server.use(
      http.get('*/api/v1/clients', () =>
        HttpResponse.json({
          items: [client],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
      ),
    );

    renderWithProviders(<ClientsPage />, { session: testSession(['crm_clients:V']) });

    expect(await screen.findByRole('cell', { name: 'Budi' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Simpan' })).not.toBeInTheDocument();
  });
});
```

Lihat [testing.md](testing.md).

## 8. Periksa

```sh
pnpm format
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Lalu buka halamannya pada 360 px, tema terang dan gelap, dan coba dengan keyboard.
