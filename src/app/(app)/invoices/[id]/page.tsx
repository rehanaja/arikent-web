import type { Metadata } from 'next';

import { InvoiceView } from '@/features/invoices';

export const metadata: Metadata = { title: 'Detail invoice' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceView id={id} />;
}
