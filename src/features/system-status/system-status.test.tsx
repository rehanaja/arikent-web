import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { errorBody, healthy } from '@/test/handlers';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { SystemStatus } from '.';

const dbDown = () =>
  HttpResponse.json(
    { ...healthy, status: 'error', details: { database: { status: 'down' } } },
    { status: 503 },
  );

describe('halaman Status Sistem', () => {
  it('menampilkan kondisi sehat dan versi', async () => {
    renderWithProviders(<SystemStatus />);

    expect(await screen.findByText('Terhubung')).toBeInTheDocument();
    expect(await screen.findByText('Aktif')).toBeInTheDocument();
    expect(screen.getByText('1.0.0')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menampilkan 503 sebagai database tidak terhubung, bukan error', async () => {
    server.use(http.get('*/api/health/ready', dbDown));

    renderWithProviders(<SystemStatus />);

    expect(await screen.findByText('Tidak terhubung')).toBeInTheDocument();
    expect(await screen.findByText('Aktif')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menandai API tidak terjangkau saat jaringan gagal', async () => {
    server.use(
      http.get('*/api/health', () => HttpResponse.error()),
      http.get('*/api/health/ready', () => HttpResponse.error()),
    );

    renderWithProviders(<SystemStatus />);

    expect(await screen.findByText('Tidak terjangkau')).toBeInTheDocument();
    expect(await screen.findByText('Tidak diketahui')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Tidak dapat terhubung');
  });

  it('menampilkan requestId dan memperbarui status lewat Periksa ulang', async () => {
    server.use(
      http.get('*/api/health', () => errorBody(500, 'INTERNAL_ERROR', 'Server bermasalah'), {
        once: true,
      }),
    );
    const { user } = renderWithProviders(<SystemStatus />);
    expect(await screen.findByRole('alert')).toHaveTextContent('ID permintaan: req-test');
    await screen.findByText('Terhubung');

    await user.click(screen.getByRole('button', { name: 'Periksa ulang' }));

    expect(await screen.findByText('Aktif')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
