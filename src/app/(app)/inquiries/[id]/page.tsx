import type { Metadata } from 'next';

import { InquiryView } from '@/features/inquiries';

export const metadata: Metadata = { title: 'Detail inquiry' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InquiryView id={id} />;
}
