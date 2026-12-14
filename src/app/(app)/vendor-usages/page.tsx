import type { Metadata } from 'next';

import { VendorUsagesPage } from '@/features/vendors';

export const metadata: Metadata = { title: 'Vendor Usage' };

export default function Page() {
  return <VendorUsagesPage />;
}
