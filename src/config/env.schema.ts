import { z } from 'zod';

/**
 * Skema environment. File ini tidak membaca `process.env`; pemanggil yang
 * menyerahkan sumber nilainya (lihat env.server.ts, env.client.ts, next.config.ts).
 */

/** URL http(s) tanpa garis miring di akhir, mis. `http://localhost:3000`. */
const httpUrl = z
  .url({ protocol: /^https?$/, error: 'harus URL http(s) yang valid' })
  .transform((value) => value.replace(/\/+$/, ''));

/** Variabel khusus server. Tidak boleh diimpor oleh kode klien. */
export const serverEnvSchema = z.object({
  /** Base URL arikent-api tanpa prefix `/api`. Tujuan proxy `/api/*`. */
  API_URL: httpUrl,
});

/**
 * Variabel yang dikirim ke browser. Wajib berawalan `NEXT_PUBLIC_` dan nilainya
 * di-inline saat `next build`. Belum ada yang dipakai.
 */
export const clientEnvSchema = z.object({});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

/** Error konfigurasi yang menyebut setiap variabel bermasalah. */
export class EnvValidationError extends Error {
  constructor(issues: readonly z.core.$ZodIssue[]) {
    const lines = issues.map((issue) => {
      const name = issue.path.length > 0 ? issue.path.join('.') : '(root)';
      const message = issue.code === 'invalid_type' ? 'wajib diisi' : issue.message;
      return `  - ${name}: ${message}`;
    });
    super(
      `Konfigurasi environment tidak valid:\n${lines.join('\n')}\n` +
        'Lihat .env.example dan docs/configuration.md.',
    );
    this.name = 'EnvValidationError';
  }
}

/** Memvalidasi `source` dengan `schema`; melempar `EnvValidationError` bila gagal. */
export function parseEnv<T extends z.ZodType>(
  schema: T,
  source: Record<string, string | undefined>,
): z.infer<T> {
  // String kosong (mis. `API_URL=` di .env) diperlakukan sama dengan tidak diisi.
  const normalized = Object.fromEntries(
    Object.entries(source).map(([key, value]) => [key, value === '' ? undefined : value]),
  );
  const result = schema.safeParse(normalized);
  if (!result.success) {
    throw new EnvValidationError(result.error.issues);
  }
  return result.data;
}
