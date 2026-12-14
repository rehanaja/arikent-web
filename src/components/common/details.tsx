import type { ReactNode } from 'react';

import { EMPTY_VALUE } from '@/lib/format';

/** Daftar "label: nilai" untuk halaman detail. */
export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium break-words whitespace-pre-line">
            {value === null || value === undefined || value === '' ? EMPTY_VALUE : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
