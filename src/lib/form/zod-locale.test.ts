import { describe, expect, it } from 'vitest';
import * as z from 'zod';

import '.';

const message = (schema: z.ZodType, input: unknown) =>
  schema.safeParse(input).error?.issues[0]?.message;

describe('pesan Zod berbahasa Indonesia', () => {
  it.each([
    [z.string(), undefined, 'Wajib diisi'],
    [z.string().min(1), '', 'Wajib diisi'],
    [z.number(), 'a', 'Harus berupa angka'],
    [z.string().min(3), 'a', 'Minimal 3 karakter'],
    [z.string().max(1), 'ab', 'Maksimal 1 karakter'],
    [z.array(z.string()).min(2), ['a'], 'Pilih minimal 2'],
    [z.array(z.string()).max(1), ['a', 'b'], 'Maksimal 1 pilihan'],
    [z.number().min(2), 1, 'Minimal 2'],
    [z.number().gt(0), 0, 'Harus lebih dari 0'],
    [z.number().lt(5), 5, 'Harus kurang dari 5'],
    [z.date().min(new Date('2026-01-02')), new Date('2026-01-01'), 'Paling awal 2 Jan 2026'],
    [z.date().max(new Date('2026-01-02')), new Date('2026-01-03'), 'Paling akhir 2 Jan 2026'],
    [z.email(), 'x', 'Alamat email tidak valid'],
    [z.email(), '', 'Wajib diisi'],
    [z.enum(['a']), '', 'Wajib dipilih'],
  ])('%#: %s', (schema, input, expected) => {
    expect(message(schema, input)).toBe(expected);
  });

  it('mengutamakan pesan yang ditulis di skema', () => {
    expect(message(z.string().min(1, 'Nama wajib diisi'), '')).toBe('Nama wajib diisi');
  });
});
