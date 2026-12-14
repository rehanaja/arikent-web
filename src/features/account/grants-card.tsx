'use client';

import { useQuery } from '@tanstack/react-query';

import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { moduleLabel } from '@/config/navigation';
import { ACTION_LABELS } from '@/lib/auth/labels';
import type { Action } from '@/lib/auth/permissions';
import { formatDateTime } from '@/lib/format';

import { grantsQuery } from './api';

export function GrantsCard() {
  const grants = useQuery(grantsQuery);

  return (
    <Section title="Hak tambahan" description="Hak di luar role yang diberikan khusus kepada Anda.">
      <QueryState query={grants}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tidak ada hak tambahan.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {items.map((item) => (
                <li key={`${item.module}:${item.action}`}>
                  {moduleLabel(item.module)}: {ACTION_LABELS[item.action as Action]}
                  {item.validUntil ? ` (sampai ${formatDateTime(item.validUntil)})` : ''}
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
    </Section>
  );
}
