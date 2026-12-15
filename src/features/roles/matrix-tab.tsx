'use client';

import { InfoIcon } from 'lucide-react';
import { useState } from 'react';

import { Section } from '@/components/common/section';
import { moduleLabel } from '@/config/navigation';
import { ACTION_LABELS } from '@/lib/auth/labels';
import { ACTIONS, MODULE_KEYS } from '@/lib/auth/permissions';
import { ROLE_KEYS, ROLE_LABELS, type RoleKey } from '@/lib/auth/roles';

import { roleActions } from './matrix';
import { TabBar } from './tab-bar';

const ROLE_TABS = ROLE_KEYS.map((key) => ({ key, label: ROLE_LABELS[key] }));

/** Nama lengkap tindakan untuk legenda: "V View", "C Create", dst. */
const LEGEND: Record<(typeof ACTIONS)[number], string> = {
  V: 'View',
  C: 'Create',
  E: 'Edit',
  D: 'Delete',
  A: 'Approve',
  X: 'Export',
};

/** Matriks hak awal: pilih role, lihat modul yang tersedia beserta huruf haknya. */
export function MatrixTab() {
  const [role, setRole] = useState<RoleKey>('owner');
  const available = MODULE_KEYS.filter((module) => roleActions(module, role).length > 0);
  const unavailable = MODULE_KEYS.filter((module) => roleActions(module, role).length === 0);

  return (
    <div className="flex flex-col gap-4">
      <TabBar label="Role" tabs={ROLE_TABS} value={role} onChange={setRole} idPrefix="role" />
      <ul aria-label="Arti huruf hak" className="flex flex-wrap gap-2 text-xs">
        {ACTIONS.map((action) => (
          <li
            key={action}
            title={ACTION_LABELS[action]}
            className="rounded-full bg-muted px-3 py-1 text-muted-foreground"
          >
            <span className="font-semibold text-foreground">{action}</span> {LEGEND[action]}
          </li>
        ))}
      </ul>
      <div
        id="role-panel"
        role="tabpanel"
        aria-labelledby={`role-tab-${role}`}
        className="contents"
      >
        <Section title={`${ROLE_LABELS[role]} · modul tersedia`}>
          <ul className="flex flex-col divide-y divide-border">
            {available.map((module) => {
              const actions = roleActions(module, role);
              return (
                <li
                  key={module}
                  className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between"
                >
                  <span className="text-sm font-medium">{moduleLabel(module)}</span>
                  <span
                    className="font-mono text-xs tracking-widest text-muted-foreground"
                    aria-label={actions.map((action) => ACTION_LABELS[action]).join(', ')}
                  >
                    {actions.join(' ')}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
        <Section title="Tidak tersedia">
          <p className="text-sm text-muted-foreground">
            {unavailable.length === 0
              ? 'Semua modul tersedia.'
              : unavailable.map((module) => moduleLabel(module)).join(' · ')}
          </p>
        </Section>
      </div>
      <p className="flex items-start gap-2 rounded-lg bg-info p-3 text-sm text-info-foreground">
        <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        Payment Tracking dan Honor & Event Cost Recap adalah proyeksi Income & Expenses. Hak awal
        tidak diubah di aplikasi; kebutuhan khusus diberikan lewat grant tambahan.
      </p>
    </div>
  );
}
