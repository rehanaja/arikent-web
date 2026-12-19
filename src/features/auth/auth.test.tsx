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

  it('menampilkan pesan server saat gagal, tanpa mengalihkan', async () => {
    vi.mocked(replaceLocation).mockClear();
    server.use(
      http.post('*/api/v1/auth/login', () =>
        errorBody(401, 'UNAUTHENTICATED', 'Username atau password salah'),
      ),
    );

    await signIn();

    expect(await screen.findByRole('alert')).toHaveTextContent('Username atau password salah');
    expect(replaceLocation).not.toHaveBeenCalled();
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
