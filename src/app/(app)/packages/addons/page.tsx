import type { Metadata } from 'next';

import { PackageAddonsPage } from '@/features/packages';

export const metadata: Metadata = { title: 'Add-on Paket' };

export default function Page() {
  return <PackageAddonsPage />;
}
