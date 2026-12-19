import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { errorBody } from '@/test/handlers';
import { makeTestQueryClient, renderWithProviders, testSession } from '@/test/render';
import { server } from '@/test/server';

import { Can } from './can';
import { replaceLocation } from './replace-location';
import { apiSessionSource } from './session';
import { SessionProvider, useSession } from './session-provider';

vi.mock('./replace-location', () => ({ replaceLocation: vi.fn() }));

const me = {
  id: '1',
  username: 'marketing',
  fullName: 'Marketing Uji',
  role: 'admin_marketing',
  themePref: 'system',
  mustChangePassword: false,
  permissions: ['marketing:V'],
};

function Who() {
  return <p>{useSession().user.fullName}</p>;
}

function renderApiSession() {
  render(
    <QueryClientProvider client={makeTestQueryClient()}>
      <SessionProvider source={apiSessionSource} passwordChange={<h1>Ganti password</h1>}>
        <Who />
      </SessionProvider>
    </QueryClientProvider>,
  );
}

describe('SessionProvider', () => {
  it('merender halaman setelah sesi dimuat', async () => {
    server.use(http.get('*/api/v1/auth/me', () => HttpResponse.json(me)));

    renderApiSession();

    expect(screen.getByRole('status')).toHaveTextContent('Memeriksa sesi');
    expect(await screen.findByText('Marketing Uji')).toBeInTheDocument();
  });

  it('mengalihkan ke login dengan next saat 401', async () => {
    window.history.replaceState(null, '', '/clients?page=2');
    server.use(http.get('*/api/v1/auth/me', () => errorBody(401, 'UNAUTHENTICATED', 'Sesi habis')));

    renderApiSession();

    await waitFor(() => {
      expect(replaceLocation).toHaveBeenCalledWith(
        '/login?next=%2Fclients%3Fpage%3D2&sesi=berakhir',
      );
    });
    expect(screen.getByRole('status')).toHaveTextContent('Mengalihkan');
  });

  it('menahan akun yang masih wajib ganti password', async () => {
    server.use(
      http.get('*/api/v1/auth/me', () => HttpResponse.json({ ...me, mustChangePassword: true })),
    );

    renderApiSession();

    expect(await screen.findByRole('heading', { name: 'Ganti password' })).toBeVisible();
    expect(screen.queryByText('Marketing Uji')).not.toBeInTheDocument();
  });

  it('menawarkan coba lagi bila sesi tidak bisa diperiksa', async () => {
    server.use(http.get('*/api/v1/auth/me', () => HttpResponse.json(me)));
    server.use(http.get('*/api/v1/auth/me', () => HttpResponse.error(), { once: true }));

    renderApiSession();
    await userEvent.click(await screen.findByRole('button', { name: 'Coba lagi' }));

    expect(await screen.findByText('Marketing Uji')).toBeInTheDocument();
  });
});

describe('<Can>', () => {
  it('menampilkan hanya aksi yang boleh', () => {
    renderWithProviders(
      <>
        <Can module="marketing" action="C">
          <button type="button">Buat</button>
        </Can>
        <Can module="marketing" action="D" fallback={<span>tanpa hapus</span>}>
          <button type="button">Hapus</button>
        </Can>
      </>,
      { session: testSession(['marketing:V', 'marketing:C']) },
    );

    expect(screen.getByRole('button', { name: 'Buat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hapus' })).not.toBeInTheDocument();
    expect(screen.getByText('tanpa hapus')).toBeInTheDocument();
  });
});
