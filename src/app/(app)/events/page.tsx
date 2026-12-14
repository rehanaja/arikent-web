import type { Metadata } from 'next';

import { EventsPage } from '@/features/events';

export const metadata: Metadata = { title: 'Event Operations' };

export default function Page() {
  return <EventsPage />;
}
