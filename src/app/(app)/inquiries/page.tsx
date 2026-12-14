import type { Metadata } from 'next';

import { InquiriesPage } from '@/features/inquiries';

export const metadata: Metadata = { title: 'Inquiry' };

export default function Page() {
  return <InquiriesPage />;
}
