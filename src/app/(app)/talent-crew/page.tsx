import type { Metadata } from 'next';

import { TalentCrewPage } from '@/features/resources';

export const metadata: Metadata = { title: 'Talent & Crew' };

export default function Page() {
  return <TalentCrewPage />;
}
