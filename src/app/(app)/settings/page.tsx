import type { Metadata } from 'next';

import { PageHeader } from '@/components/common/page-header';
import { ReadinessSection } from '@/features/events';
import { CategorySection } from '@/features/finance';
import { PolicySections } from '@/features/policies';
import { TemplateSection } from '@/features/whatsapp';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" description="Data acuan dan konfigurasi." />
      <PolicySections />
      <CategorySection />
      <ReadinessSection />
      <TemplateSection />
    </>
  );
}
