import type { Metadata } from 'next';

import { DownPaymentDetail } from '@/features/down-payments';

export const metadata: Metadata = { title: 'Detail DP' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DownPaymentDetail id={id} />;
}
