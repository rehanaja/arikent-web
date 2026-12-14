import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { renderWithProviders } from '@/test/render';

import type { FieldSpec, FormValues } from './fields';
import { FormDialog } from './form-dialog';

const fields: FieldSpec[] = [
  { name: 'name', label: 'Nama', kind: 'text', required: true },
  { name: 'amount', label: 'Nominal', kind: 'money', min: 1 },
];

async function open(onSubmit: (values: FormValues) => Promise<unknown>) {
  const { user } = renderWithProviders(
    <FormDialog
      trigger={<Button>Buka</Button>}
      title="Contoh"
      fields={fields}
      submitLabel="Simpan"
      invalidate={[]}
      onSubmit={onSubmit}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Buka' }));
  return user;
}

describe('FormDialog', () => {
  it('menahan kiriman yang tidak sah', async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    const user = await open(onSubmit);

    await user.type(screen.getByLabelText('Nominal'), '1.000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByText('Wajib diisi')).toBeInTheDocument();
    expect(screen.getByText('Isi angka bulat tanpa titik')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('mengirim nilai bertipe lalu menutup dialog', async () => {
    const sent: unknown[] = [];
    const user = await open((values) => {
      sent.push({ name: values.text('name'), amount: values.optionalNumber('amount') });
      return Promise.resolve();
    });

    await user.type(screen.getByLabelText('Nama'), '  Contoh  ');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(sent).toEqual([{ name: 'Contoh', amount: null }]);
  });

  it('tetap terbuka dan menampilkan pesan server saat ditolak', async () => {
    const user = await open(() =>
      Promise.reject(
        new ApiError({ status: 422, code: 'BUSINESS_RULE_VIOLATION', message: 'Tidak boleh' }),
      ),
    );

    await user.type(screen.getByLabelText('Nama'), 'Contoh');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak boleh');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
