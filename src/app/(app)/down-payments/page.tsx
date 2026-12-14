import type { Metadata } from 'next';

import { DownPaymentsPage } from '@/features/down-payments';

export const metadata: Metadata = { title: 'DP' };

export default function Page() {
  return <DownPaymentsPage />;
}
