import * as z from 'zod';

/** Aturan password arikent-api: minimal 8 karakter, berisi huruf dan angka. */
export const newPassword = z
  .string()
  .min(8)
  .regex(/(?=.*\p{L})(?=.*\d)/u, 'Harus berisi huruf dan angka');

export const PASSWORD_HINT = 'Minimal 8 karakter, berisi huruf dan angka.';

export const passwordMismatch = {
  message: 'Password tidak sama',
  path: ['confirmation'],
};
