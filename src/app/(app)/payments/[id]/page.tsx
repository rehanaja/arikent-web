import type { Metadata } from 'next';

import { PaymentDetail } from '@/features/payments';

export const metadata: Metadata = { title: 'Detail pembayaran' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentDetail id={id} />;
}
