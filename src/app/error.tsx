'use client';

import { type ErrorBoundaryProps, ErrorFallback } from '@/components/common/error-fallback';

// Menangkap error di luar layout `(app)`, termasuk error dari layout `(app)` sendiri.
export default function RootError(props: ErrorBoundaryProps) {
  return (
    <main className="mx-auto max-w-lg p-3">
      <ErrorFallback {...props} />
    </main>
  );
}
