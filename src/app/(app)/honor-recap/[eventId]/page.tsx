import type { Metadata } from 'next';

import { RecapDetail } from '@/features/finance';

export const metadata: Metadata = { title: 'Biaya acara' };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <RecapDetail eventId={eventId} />;
}
