'use client';

import { usePathname } from 'next/navigation';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { findNavEntry } from '@/config/navigation';
import { useSession } from '@/lib/auth/session-provider';

/** Kelompok › Modul, sesuai Figma. Halaman detail menambah segmennya sendiri nanti. */
export function AppBreadcrumbs() {
  const { user } = useSession();
  const entry = findNavEntry(usePathname(), user.role, user.dataScope);
  if (!entry) return null;

  return (
    <Breadcrumb className="px-1">
      <BreadcrumbList>
        {entry.group.label ? (
          <>
            <BreadcrumbItem>{entry.group.label}</BreadcrumbItem>
            <BreadcrumbSeparator />
          </>
        ) : null}
        <BreadcrumbItem>
          <BreadcrumbPage className="font-medium">{entry.item.label}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
