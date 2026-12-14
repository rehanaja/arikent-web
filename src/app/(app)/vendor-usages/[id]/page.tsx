import type { Metadata } from 'next';

import { VendorUsageDetail } from '@/features/vendors';

export const metadata: Metadata = { title: 'Detail pemakaian vendor' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VendorUsageDetail id={id} />;
}
