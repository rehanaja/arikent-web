import type { Metadata } from 'next';

import { PackageApprovalsPage } from '@/features/packages';

export const metadata: Metadata = { title: 'Antrean Approval Paket' };

export default function Page() {
  return <PackageApprovalsPage />;
}
