import type { Metadata } from 'next';

import { VendorsPage } from '@/features/vendors';

export const metadata: Metadata = { title: 'Vendors' };

export default function Page() {
  return <VendorsPage />;
}
