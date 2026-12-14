import type { Metadata } from 'next';

import { IssuesPage } from '@/features/events';

export const metadata: Metadata = { title: 'Kendala acara' };

export default function Page() {
  return <IssuesPage />;
}
