'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { isActivePath, navigationForRole, type NavItem } from '@/config/navigation';
import { can } from '@/lib/auth/permissions';
import { useSession } from '@/lib/auth/session-provider';
import { cn } from '@/lib/utils';

// "Navigation/Item" di Figma: 48 px, radius 6, ikon 20 px.
const itemClass =
  'flex min-h-12 w-full items-center gap-2 rounded-md p-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset';

interface SidebarNavProps {
  /** Tampilan rail: hanya ikon, nama muncul lewat tooltip dan pembaca layar. */
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const id = useId();
  const { user, permissions } = useSession();
  const groups = navigationForRole(user.role, user.dataScope)
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(permissions, item.module, 'V')),
    }))
    .filter((group) => group.items.length > 0);

  const renderItem = ({ label, href, icon: Icon }: NavItem) => {
    const content = (
      <>
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span className={cn(collapsed && 'sr-only')}>{label}</span>
      </>
    );
    const active = href !== undefined && isActivePath(pathname, href);
    const element = href ? (
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(itemClass, active ? 'bg-selected text-primary' : 'hover:bg-secondary')}
      >
        {content}
      </Link>
    ) : (
      <span role="link" aria-disabled="true" className={cn(itemClass, 'opacity-45')}>
        {content}
        <span className="sr-only">(belum tersedia)</span>
      </span>
    );

    if (!collapsed) return element;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{element}</TooltipTrigger>
        <TooltipContent side="right">{href ? label : `${label} (belum tersedia)`}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-4">
      {groups.map((group, index) => {
        const headingId = `${id}-${String(index)}`;
        return (
          <div key={group.label ?? 'utama'} className="flex flex-col gap-1">
            {group.label ? (
              <p
                id={headingId}
                className={cn(
                  'px-3 text-xs font-medium text-muted-foreground uppercase',
                  collapsed && 'sr-only',
                )}
              >
                {group.label}
              </p>
            ) : null}
            <ul aria-labelledby={group.label ? headingId : undefined} className="flex flex-col">
              {group.items.map((item) => (
                <li key={item.label}>{renderItem(item)}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
