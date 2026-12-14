import type { Metadata } from 'next';

import { BookingDetail } from '@/features/bookings';

export const metadata: Metadata = { title: 'Detail booking' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingDetail id={id} />;
}
