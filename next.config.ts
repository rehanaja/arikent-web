import type { NextConfig } from 'next';

import { clientEnvSchema, parseEnv, serverEnvSchema } from './src/config/env.schema';

// Validasi env saat config dimuat: `next dev`, `next build`, dan `next start` gagal
// dengan pesan yang menyebut nama variabel bila env tidak valid.
const env = parseEnv(serverEnvSchema, process.env);
parseEnv(clientEnvSchema, process.env);

const nextConfig: NextConfig = {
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
};

export default nextConfig;
