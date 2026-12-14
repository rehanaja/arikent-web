import type { Metadata } from 'next';

import { EventView } from '@/features/events';

export const metadata: Metadata = { title: 'Detail acara' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventView id={id} />;
}
