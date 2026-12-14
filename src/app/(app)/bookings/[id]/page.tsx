import type { Metadata } from 'next';

import { BookingView } from '@/features/bookings';

export const metadata: Metadata = { title: 'Detail booking' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingView id={id} />;
}
