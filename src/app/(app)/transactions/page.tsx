import type { Metadata } from 'next';

import { TransactionsPage } from '@/features/finance';

export const metadata: Metadata = { title: 'Income & Expenses' };

export default function Page() {
  return <TransactionsPage />;
}
