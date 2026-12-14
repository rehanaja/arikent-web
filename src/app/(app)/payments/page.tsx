import type { Metadata } from 'next';

import { PaymentsPage } from '@/features/payments';

export const metadata: Metadata = { title: 'Payment Tracking' };

export default function Page() {
  return <PaymentsPage />;
}
