'use client';

import './globals.css';

import { type ErrorBoundaryProps, ErrorFallback } from '@/components/common/error-fallback';

// Pengganti root layout bila layout itu sendiri gagal: tanpa provider tema.
export default function GlobalError(props: ErrorBoundaryProps) {
  return (
    <html lang="id">
      <body className="min-h-dvh antialiased">
        <title>Terjadi kesalahan | Arikent ERP</title>
        <main className="mx-auto max-w-lg p-3">
          <ErrorFallback {...props} />
        </main>
      </body>
    </html>
  );
}
