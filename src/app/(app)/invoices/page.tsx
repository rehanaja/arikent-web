import type { Metadata } from 'next';

import { InvoicesPage } from '@/features/invoices';

export const metadata: Metadata = { title: 'Invoice' };

export default function Page() {
  return <InvoicesPage />;
}
