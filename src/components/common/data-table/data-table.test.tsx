import { queryOptions } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Component, type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ErrorFallback } from '@/components/common/error-fallback';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { errorBody } from '@/test/handlers';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { createDataColumns, DataTable } from '.';
import { pageNumbers } from './page-numbers';

type Row = ApiSchema<'ClientDto'>;

const column = createDataColumns<Row>();
const columns = column.columns([column.accessor('name', { header: 'Nama' })]);

/** 45 klien secara default; mengembalikan daftar query yang diterima "server". */
function serveClients(total = 45) {
  const requests: string[] = [];
  server.use(
    http.get('*/api/v1/clients', ({ request }) => {
      const params = new URL(request.url).searchParams;
      requests.push(params.toString());
      const page = Number(params.get('page'));
      const limit = Number(params.get('limit'));
      const start = (page - 1) * limit;
      const items = Array.from({ length: Math.max(0, Math.min(limit, total - start)) }, (_, i) => ({
        id: String(start + i + 1),
        name: `Klien ${String(start + i + 1)}`,
      }));
      return HttpResponse.json({
        items,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    }),
  );
  return requests;
}

const table = (
  <DataTable
    label="Daftar klien"
    columns={columns}
    getRowId={(row) => row.id}
    query={(params) =>
      queryOptions({
        queryKey: ['clients', params],
        queryFn: ({ signal }) =>
          unwrap(api.GET('/api/v1/clients', { params: { query: params }, signal })),
      })
    }
  />
);

class Boundary extends Component<{ children: ReactNode }, { error: unknown }> {
  override state: { error: unknown } = { error: null };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  override render() {
    return this.state.error ? (
      <ErrorFallback error={this.state.error} retry={() => undefined} />
    ) : (
      this.props.children
    );
  }
}

/** Meniru pergi lalu kembali ke halaman (boundary dan tabel dipasang ulang). */
function Revisit() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        Pindah halaman
      </button>
      {open ? <Boundary>{table}</Boundary> : null}
    </>
  );
}

describe('DataTable', () => {
  it('menampilkan baris dan menyimpan halaman di URL', async () => {
    serveClients();
    const { user } = renderWithProviders(table);

    expect(await screen.findByRole('cell', { name: 'Klien 1' })).toBeInTheDocument();
    expect(screen.getByText('1–20 dari 45 data')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Halaman berikutnya' }));

    expect(await screen.findByRole('cell', { name: 'Klien 21' })).toBeInTheDocument();
    expect(window.location.search).toBe('?page=2');

    await user.click(screen.getByRole('button', { name: 'Halaman sebelumnya' }));
    expect(window.location.search).toBe('');
  });

  it('memangkas limit dari URL ke 100', async () => {
    const requests = serveClients(150);
    window.history.replaceState(null, '', '/clients?limit=500');

    renderWithProviders(table);

    expect(await screen.findByText('1–100 dari 150 data')).toBeInTheDocument();
    expect(requests).toEqual(['page=1&limit=100']);
  });

  it('mengganti ukuran halaman dan kembali ke halaman 1', async () => {
    serveClients();
    window.history.replaceState(null, '', '/clients?page=2');
    const { user } = renderWithProviders(table);
    await screen.findByRole('cell', { name: 'Klien 21' });

    await user.click(screen.getByRole('combobox', { name: 'Jumlah baris per halaman' }));
    await user.click(await screen.findByRole('option', { name: '50 baris' }));

    expect(await screen.findByText('1–45 dari 45 data')).toBeInTheDocument();
    expect(window.location.search).toBe('?limit=50');
  });

  it('menampilkan keadaan kosong untuk halaman di luar jangkauan', async () => {
    serveClients();
    window.history.replaceState(null, '', '/clients?page=9');
    const { user } = renderWithProviders(table);

    expect(await screen.findByText('Halaman ini kosong')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ke halaman pertama' }));

    expect(await screen.findByRole('cell', { name: 'Klien 1' })).toBeInTheDocument();
  });

  it('menampilkan keadaan kosong tanpa data', async () => {
    serveClients(0);

    renderWithProviders(table);

    expect(await screen.findByText('Belum ada data')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Halaman' })).not.toBeInTheDocument();
  });

  it('menampilkan error beserta ID permintaan lalu bisa dicoba lagi', async () => {
    serveClients();
    server.use(
      http.get('*/api/v1/clients', () => errorBody(500, 'INTERNAL_ERROR', 'Server bermasalah'), {
        once: true,
      }),
    );
    const { user } = renderWithProviders(table);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/ID permintaan: req-test/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));

    expect(await screen.findByRole('cell', { name: 'Klien 1' })).toBeInTheDocument();
  });

  it('melempar 403 ke error boundary sebagai halaman akses ditolak', async () => {
    server.use(http.get('*/api/v1/clients', () => errorBody(403, 'FORBIDDEN', 'Tidak boleh')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    renderWithProviders(<Boundary>{table}</Boundary>);

    expect(await screen.findByRole('heading', { name: 'Akses ditolak' })).toBeInTheDocument();
  });
});

describe('setelah 403', () => {
  it('bertanya lagi ke API saat halaman dikunjungi ulang', async () => {
    serveClients();
    server.use(
      http.get('*/api/v1/clients', () => errorBody(403, 'FORBIDDEN', 'Tidak boleh'), {
        once: true,
      }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { user } = renderWithProviders(<Revisit />);
    await screen.findByRole('heading', { name: 'Akses ditolak' });

    await user.click(screen.getByRole('button', { name: 'Pindah halaman' }));
    await user.click(screen.getByRole('button', { name: 'Pindah halaman' }));

    expect(await screen.findByRole('cell', { name: 'Klien 1' })).toBeInTheDocument();
  });
});

describe('pageNumbers', () => {
  it.each([
    [1, 3, [1, 2, 3]],
    [1, 10, [1, 2, 3, 4, 5, 'gap', 10]],
    [5, 10, [1, 'gap', 4, 5, 6, 'gap', 10]],
    [10, 10, [1, 'gap', 6, 7, 8, 9, 10]],
  ])('halaman %i dari %i', (current, total, expected) => {
    expect(pageNumbers(current, total)).toEqual(expected);
  });
});
