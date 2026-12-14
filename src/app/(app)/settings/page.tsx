import type { Metadata } from 'next';

import { PageHeader } from '@/components/common/page-header';
import { PolicySections } from '@/features/policies';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Data acuan dan konfigurasi." />
      <PolicySections />
    </>
  );
}
