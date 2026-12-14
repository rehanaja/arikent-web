import { clientEnv, isProductionBuild } from '@/config/env.client';

/**
 * `api`: sesi dari arikent-api. `dev`: akses penuh tanpa login, untuk pengembangan
 * sebelum form masuk tersedia. Tanpa `NEXT_PUBLIC_AUTH_MODE`, build production
 * memakai `api` agar tidak terbuka tanpa sengaja.
 */
export const authMode: 'dev' | 'api' =
  clientEnv.NEXT_PUBLIC_AUTH_MODE ?? (isProductionBuild ? 'api' : 'dev');

/** Nama cookie sesi yang dipasang arikent-api (`HttpOnly`; tidak terbaca JavaScript). */
export const SESSION_COOKIE = 'arikent_sid';
