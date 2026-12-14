import type { Metadata } from 'next';

import { RecapPage } from '@/features/finance';

export const metadata: Metadata = { title: 'Honor & Event Cost Recap' };

export default function Page() {
  return <RecapPage />;
}
