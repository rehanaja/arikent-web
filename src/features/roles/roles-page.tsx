'use client';

import { useState } from 'react';

import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';

import { GrantTab } from './grant-tab';
import { MatrixTab } from './matrix-tab';
import { TabBar } from './tab-bar';

const TABS = [
  { key: 'matrix', label: 'Matriks hak' },
  { key: 'grant', label: 'Grant tambahan' },
  { key: 'history', label: 'Riwayat' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

function HistoryTab() {
  const canAudit = useCan('audit_log', 'V');
  return (
    <Section title="Riwayat perubahan hak">
      <p className="text-sm text-muted-foreground">
        Setiap perubahan hak role serta pemberian dan pencabutan grant tercatat di audit log beserta
        pelaku dan waktunya.
      </p>
      {canAudit ? (
        <p className="text-sm">
          <TextLink href="/audit-log">Buka Audit Log</TextLink>
        </p>
      ) : null}
    </Section>
  );
}

export function RolesPage() {
  const [tab, setTab] = useState<TabKey>('matrix');
  return (
    <RequirePermission module="role_permission">
      <PageHeader
        title="Role & Permission"
        description="Hak tiap role diatur Owner; hak tambahan untuk satu orang lewat grant."
      />
      <TabBar label="Bagian" tabs={TABS} value={tab} onChange={setTab} idPrefix="roles" />
      <div
        id="roles-panel"
        role="tabpanel"
        aria-labelledby={`roles-tab-${tab}`}
        className="flex flex-col gap-4"
      >
        {tab === 'matrix' ? <MatrixTab /> : null}
        {tab === 'grant' ? <GrantTab /> : null}
        {tab === 'history' ? <HistoryTab /> : null}
      </div>
    </RequirePermission>
  );
}
