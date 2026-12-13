import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Jangan bocorkan teknologi server lewat header `X-Powered-By`.
  poweredByHeader: false,
  reactStrictMode: true,
  // Route bertipe: <Link href> dan router dicek saat typecheck.
  typedRoutes: true,
  // `next dev` tidak menulis AGENTS.md otomatis. Instruksi untuk agen AI dikelola manual,
  // dan versi dependency dipatok (upgrade lewat issue/PR, bukan pengingat CLI).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
