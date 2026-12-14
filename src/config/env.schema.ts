import { z } from 'zod';

/**
 * Skema environment. File ini tidak membaca `process.env`; pemanggil yang
 * menyerahkan sumber nilainya (lihat env.server.ts, env.client.ts, next.config.ts).
 */

/**
 * Origin http(s) saja, mis. `http://localhost:3000` atau `https://api.contoh.id`.
 * Path, query, hash, dan kredensial ditolak: semuanya akan merusak tujuan proxy
 * (mis. `/api` ganda) atau ikut tercetak di log. Hasilnya tanpa garis miring akhir.
 */
const httpOrigin = z
  .url({
    protocol: /^https?$/,
    hostname: z.regexes.hostname,
    error: 'harus URL http(s) yang valid',
  })
  .superRefine((value, ctx) => {
    // Zod tetap menjalankan refinement walau cek `url` di atas gagal.
    if (!URL.canParse(value)) return;
    const url = new URL(value);
    if (url.username !== '' || url.password !== '') {
      ctx.addIssue({ code: 'custom', message: 'tidak boleh berisi kredensial (user:password@)' });
    }
    if (url.pathname !== '/' || url.search !== '' || url.hash !== '') {
      ctx.addIssue({
        code: 'custom',
        message: 'harus origin saja tanpa path, query, atau hash (mis. http://localhost:3000)',
      });
    }
  })
  .transform((value) => new URL(value).origin);

/** Variabel khusus server. Tidak boleh diimpor oleh kode klien. */
export const serverEnvSchema = z.object({
  /** Origin arikent-api (tanpa prefix `/api`). Tujuan proxy `/api/*`. */
  API_URL: httpOrigin,
});

/**
 * Variabel yang dikirim ke browser. Wajib berawalan `NEXT_PUBLIC_` dan nilainya
 * di-inline saat `next build`.
 */
export const clientEnvSchema = z.object({
  /** Sumber sesi; lihat src/lib/auth/mode.ts dan docs/security.md. */
  NEXT_PUBLIC_AUTH_MODE: z.enum(['dev', 'api'], { error: 'harus `dev` atau `api`' }).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

/** Error konfigurasi yang menyebut setiap variabel bermasalah. */
export class EnvValidationError extends Error {
  /**
   * @param issues  Issue dari Zod.
   * @param source  Nilai yang divalidasi; dipakai untuk membedakan variabel yang
   *                tidak diisi dari variabel yang diisi tetapi salah.
   */
  constructor(issues: readonly z.core.$ZodIssue[], source: Record<string, unknown>) {
    const lines = issues.map((issue) => {
      const name = issue.path.length > 0 ? issue.path.join('.') : '(root)';
      const key = issue.path[0];
      const missing = typeof key === 'string' && source[key] === undefined;
      return `  - ${name}: ${missing ? 'wajib diisi' : issue.message}`;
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
    throw new EnvValidationError(result.error.issues, normalized);
  }
  return result.data;
}
