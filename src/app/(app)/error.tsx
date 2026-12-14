'use client';

import { type ErrorBoundaryProps, ErrorFallback } from '@/components/common/error-fallback';

export default function AppError(props: ErrorBoundaryProps) {
  return <ErrorFallback {...props} />;
}
