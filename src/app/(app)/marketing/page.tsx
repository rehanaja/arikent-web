import type { Metadata } from 'next';

import { MarketingPage } from '@/features/marketing';

export const metadata: Metadata = { title: 'Marketing' };

export default function Page() {
  return <MarketingPage />;
}
