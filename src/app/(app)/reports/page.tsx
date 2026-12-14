import type { Metadata } from 'next';

import { ReportPage } from '@/features/finance';

export const metadata: Metadata = { title: 'Financial Reports' };

export default function Page() {
  return <ReportPage />;
}
