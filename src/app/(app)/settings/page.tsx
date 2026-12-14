import type { Metadata } from 'next';

import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { ReadinessSection } from '@/features/events';
import { CategorySection } from '@/features/finance';
import { PlatformSection } from '@/features/marketing';
import { PolicySections } from '@/features/policies';
import { GeneralSections } from '@/features/settings';
import { TemplateSection } from '@/features/whatsapp';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
  return (
    <RequirePermission module="settings">
      <PageHeader title="Settings" description="Data acuan dan konfigurasi." />
      <GeneralSections />
      <PolicySections />
      <CategorySection />
      <PlatformSection />
      <ReadinessSection />
      <TemplateSection />
    </RequirePermission>
  );
}
