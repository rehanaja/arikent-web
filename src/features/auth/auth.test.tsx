import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { replaceLocation } from '@/lib/auth/replace-location';
import { errorBody } from '@/test/handlers';
import { renderWithProviders } from '@/test/render';
import { server } from '@/test/server';

import { ChangePasswordForm, LoginForm } from '.';

vi.mock('@/lib/auth/replace-location', () => ({ replaceLocation: vi.fn() }));

async function signIn(next?: string) {
  const { user } = renderWithProviders(<LoginForm next={next} />);
  await user.type(screen.getByLabelText('Identitas akun'), 'marketing');
  await user.type(screen.getByLabelText('Kata sandi'), 'contoh-123');
  await user.click(screen.getByRole('button', { name: 'Masuk' }));
}

describe('form masuk', () => {
  it.each([
    ['/clients', '/clients'],
    ['//jahat.id', '/dashboard'],
  ])('setelah berhasil menuju tujuan yang aman (%s)', async (next, target) => {
    server.use(http.post('*/api/v1/auth/login', () => new HttpResponse(null, { status: 204 })));

    await signIn(next);

    await waitFor(() => {
      expect(replaceLocation).toHaveBeenLastCalledWith(target);
    });
  });

  it('menampilkan pesan login gagal dan menandai kata sandi, tanpa mengalihkan', async () => {
    vi.mocked(replaceLocation).mockClear();
    server.use(
      http.post('*/api/v1/auth/login', () =>
        errorBody(401, 'UNAUTHENTICATED', 'Username atau password salah'),
      ),
    );

    await signIn();

    expect(await screen.findByText(/Identitas akun atau kata sandi tidak sesuai/)).toBeVisible();
    expect(screen.getByLabelText('Kata sandi')).toHaveValue('');
    expect(screen.getByLabelText('Kata sandi')).toBeInvalid();
    expect(screen.getByText('Periksa kembali kata sandi Anda.')).toBeInTheDocument();
    expect(screen.getByLabelText('Identitas akun')).toHaveValue('marketing');
    expect(screen.getByText(/Lupa kata sandi\? Hubungi Owner/)).toBeInTheDocument();
    expect(replaceLocation).not.toHaveBeenCalled();
  });

  it('menampilkan pesan akun nonaktif saat API menolak dengan 403', async () => {
    server.use(
      http.post('*/api/v1/auth/login', () => errorBody(403, 'FORBIDDEN', 'Akun nonaktif')),
    );

    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Akun ini nonaktif dan tidak dapat masuk. Hubungi Owner.',
    );
    expect(screen.queryByText('Periksa kembali kata sandi Anda.')).not.toBeInTheDocument();
  });

  it('menampilkan peringatan dan tombol Masuk kembali saat sesi berakhir', () => {
    renderWithProviders(<LoginForm expired />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Demi keamanan, sesi Anda berakhir otomatis',
    );
    expect(screen.getByRole('button', { name: 'Masuk kembali' })).toBeInTheDocument();
  });
});

describe('form ganti password', () => {
  it('menolak password lemah dan konfirmasi yang berbeda sebelum dikirim', async () => {
    const changed = vi.fn();
    const { user } = renderWithProviders(<ChangePasswordForm onChanged={changed} />);

    await user.type(screen.getByLabelText('Password saat ini'), 'lama-123');
    await user.type(screen.getByLabelText('Password baru'), 'tanpaangka');
    await user.type(screen.getByLabelText('Ulangi password baru'), 'beda');
    await user.click(screen.getByRole('button', { name: 'Ganti password' }));

    expect(await screen.findByText('Harus berisi huruf dan angka')).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
  });
});
