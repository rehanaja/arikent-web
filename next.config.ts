import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants';

import { clientEnvSchema, parseEnv, serverEnvSchema } from './src/config/env.schema';

// Validasi env saat config dimuat: `next dev`, `next build`, dan `next start` gagal
// dengan pesan yang menyebut nama variabel bila env tidak valid.
const env = parseEnv(serverEnvSchema, process.env);
const clientEnv = parseEnv(clientEnvSchema, process.env);

// Izin eksplisit untuk build ber-mode `dev` (dipakai smoke test). Hasilnya ditaruh di folder
// terpisah agar `next start` biasa tidak pernah menyajikannya.
const devAuthBuild = process.env.ALLOW_DEV_AUTH_BUILD === '1';

const nextConfig: NextConfig = {
  distDir: devAuthBuild ? '.next-e2e' : '.next',
  // Tanpa ini `next build` menambahkan tipe `.next-e2e` ke tsconfig.json utama.
  typescript: { tsconfigPath: devAuthBuild ? 'tsconfig.e2e.json' : 'tsconfig.json' },
  // Jangan bocorkan teknologi server lewat header `X-Powered-By`.
  poweredByHeader: false,
  reactStrictMode: true,
  // Route bertipe: <Link href> dan router dicek saat typecheck.
  typedRoutes: true,
  // `next dev` tidak menulis AGENTS.md otomatis; instruksi untuk agen AI dikelola manual.
  agentRules: false,
  experimental: {
    // Mematikan pengingat upgrade Next.js. Default (`security`) juga mengecek advisory
    // keamanan, tetapi selalu menulis blok ke AGENTS.md dan bisa menghentikan dev/build
    // yang dijalankan agen AI. Pengecekan advisory diganti Dependabot security updates
    // dan `pnpm audit` di CI (W-12, issue #12).
    agentUpgrade: false,
  },

  // Proxy same-origin ke arikent-api: browser memanggil `/api/*` di origin web, sehingga
  // cookie sesi menjadi first-party dan tidak perlu CORS. Lihat docs/configuration.md.
  rewrites() {
    return Promise.resolve([
      {
        source: '/api/:path*',
        destination: `${env.API_URL}/api/:path*`,
      },
    ]);
  },

  // Header khusus PWA agar pembaruan Service Worker & manifest langsung diterima browser.
  headers() {
    return Promise.resolve([
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
    ]);
  },
};

export default function config(phase: string): NextConfig {
  const authMode =
    clientEnv.NEXT_PUBLIC_AUTH_MODE ?? (phase === PHASE_DEVELOPMENT_SERVER ? 'dev' : 'api');
  if (phase === PHASE_PRODUCTION_BUILD && authMode === 'dev' && !devAuthBuild) {
    throw new Error(
      'NEXT_PUBLIC_AUTH_MODE=dev ditolak untuk build production (semua hak tanpa login). ' +
        'Lihat docs/security.md.',
    );
  }
  // Di-inline ke bundle klien, server, dan proxy, sehingga tidak bisa diubah saat runtime.
  return { ...nextConfig, env: { NEXT_PUBLIC_AUTH_MODE: authMode } };
}
