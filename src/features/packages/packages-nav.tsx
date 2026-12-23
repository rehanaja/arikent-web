'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { useCan, useCapability } from '@/lib/auth';
import { cn } from '@/lib/utils';

import { approvalSummaryQuery } from './api';

type SectionKey = 'catalog' | 'addons' | 'promotions' | 'approvals';

export function PackagesNav({ active }: { active: SectionKey }) {
  const canApproveAction = useCan('packages', 'A');
  const canApproveCap = useCapability('packages:approve_change');
  const canApprove = canApproveAction || canApproveCap;
  const canSubmit = useCapability('packages:submit_approval');
  const showApprovals = canApprove || canSubmit;

  const summary = useQuery({
    ...approvalSummaryQuery,
    enabled: showApprovals,
  });

  const badgeCount = canApprove
    ? (summary.data?.pending ?? 0)
    : (summary.data?.pending ?? 0) + (summary.data?.revisionRequired ?? 0);

  const tabs: { key: SectionKey; label: string; href: Route; badge?: number }[] = [
    { key: 'catalog', label: 'Katalog Paket', href: '/packages' },
    { key: 'addons', label: 'Add-on', href: '/packages/addons' },
    { key: 'promotions', label: 'Promosi', href: '/packages/promotions' },
    ...(showApprovals
      ? [
          {
            key: 'approvals' as const,
            label: canApprove ? 'Antrean Approval' : 'Status Pengajuan',
            href: '/packages/approvals' as const,
            badge: badgeCount,
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Navigasi modul Packages"
      className="flex gap-1 overflow-x-auto border-b border-border pb-2"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-selected text-primary'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
            )}
          >
            <span>{tab.label}</span>
            {tab.badge && tab.badge > 0 ? (
              <Badge variant="secondary" className="h-5 min-w-5 justify-center px-1.5 text-[11px]">
                {tab.badge}
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
