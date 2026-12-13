import type { NextConfig } from 'next';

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
};

export default nextConfig;
