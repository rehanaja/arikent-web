import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { DemoForm } from './demo-form';

async function submit(name: string, email: string) {
  const { user } = renderWithProviders(<DemoForm />);
  if (name) await user.type(screen.getByLabelText('Nama'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  await user.click(screen.getByRole('button', { name: 'Simpan' }));
}

describe('form demo', () => {
  it('memvalidasi di klien dengan pesan Bahasa Indonesia', async () => {
    await submit('', '');

    expect(await screen.findAllByText('Wajib diisi')).toHaveLength(2);
    expect(screen.getByLabelText('Nama')).toHaveFocus();
  });

  it('menaruh error server di field, sisanya di atas tombol', async () => {
    await submit('server', 'a@contoh.id');

    expect(await screen.findByText('Stok tidak mencukupi', {}, { timeout: 3000 })).toBeVisible();
    expect(screen.getByText(/kodeInternal: wajib diisi/)).toBeInTheDocument();
  }, 10_000);

  it('menandai field yang konflik', async () => {
    await submit('Budi', 'dipakai@contoh.id');

    expect(await screen.findByText('Sudah digunakan', {}, { timeout: 3000 })).toBeInTheDocument();
  });
});
