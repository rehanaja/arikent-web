import { describe, expect, it } from 'vitest';

import { clientEnvSchema, EnvValidationError, parseEnv, serverEnvSchema } from './env.schema';

describe('parseEnv', () => {
  it('menghasilkan origin API tanpa garis miring akhir', () => {
    expect(parseEnv(serverEnvSchema, { API_URL: 'http://localhost:3000/' })).toEqual({
      API_URL: 'http://localhost:3000',
    });
  });

  it.each([
    [undefined, 'wajib diisi'],
    ['', 'wajib diisi'],
    ['ftp://contoh.id', 'harus URL http(s)'],
    ['http://user:pass@contoh.id', 'tidak boleh berisi kredensial'],
    ['http://contoh.id/api', 'harus origin saja'],
  ])('menolak API_URL %s dengan menyebut nama variabel', (value, message) => {
    const parse = () => parseEnv(serverEnvSchema, { API_URL: value });

    expect(parse).toThrow(EnvValidationError);
    expect(parse).toThrow('API_URL');
    expect(parse).toThrow(message);
  });

  it('hanya menerima mode auth yang dikenal', () => {
    expect(parseEnv(clientEnvSchema, {})).toEqual({});
    expect(() => parseEnv(clientEnvSchema, { NEXT_PUBLIC_AUTH_MODE: 'off' })).toThrow(
      'NEXT_PUBLIC_AUTH_MODE',
    );
  });
});
