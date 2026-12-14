import type { Metadata } from 'next';

import { InquiryDownPayments } from '@/features/down-payments';
import { InquiryDetail } from '@/features/inquiries';

export const metadata: Metadata = { title: 'Detail inquiry' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InquiryDetail id={id} related={<InquiryDownPayments inquiryId={id} />} />;
}
