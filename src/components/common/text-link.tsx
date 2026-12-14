import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Tautan di dalam tabel atau teks menuju halaman detail. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href as Route}
      className="rounded-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </Link>
  );
}
