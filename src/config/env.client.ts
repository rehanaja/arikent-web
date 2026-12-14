import { clientEnvSchema, parseEnv } from './env.schema';

/**
 * Environment yang boleh dibaca di browser.
 *
 * Next.js hanya meng-inline `process.env.NEXT_PUBLIC_*` yang ditulis literal, jadi
 * setiap variabel harus disebut satu per satu di objek ini, mis.
 * `NEXT_PUBLIC_FOO: process.env.NEXT_PUBLIC_FOO`. Jangan meneruskan `process.env` utuh.
 */
export const clientEnv = parseEnv(clientEnvSchema, {
  NEXT_PUBLIC_AUTH_MODE: process.env.NEXT_PUBLIC_AUTH_MODE,
});

/** `true` pada hasil `next build`. */
export const isProductionBuild = process.env.NODE_ENV === 'production';
