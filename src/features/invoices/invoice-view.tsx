'use client';

import { InvoicePayments } from '@/features/payments';

import { InvoiceDetail } from './invoice-detail';

export function InvoiceView({ id }: { id: string }) {
  return <InvoiceDetail id={id} related={<InvoicePayments invoiceId={id} />} />;
}
