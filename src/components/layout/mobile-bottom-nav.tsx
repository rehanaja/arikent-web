'use client';

import { BellIcon, MenuIcon, UserRoundIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { isActivePath, mobileTabsForRole, navigationForRole } from '@/config/navigation';
import { useLogout } from '@/features/auth';
import { can } from '@/lib/auth/permissions';
import { useSession } from '@/lib/auth/session-provider';
import { cn } from '@/lib/utils';

/**
 * Bottom navigation bar + bottom sheet "Lainnya" untuk mobile (< lg),
 * mengikuti Figma "Mobile/Bottom nav" (125:281) & "M · Shell · Lainnya" (127:1603).
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const { user, permissions } = useSession();
  const logout = useLogout();

  const primaryTabs = mobileTabsForRole(user.role, user.dataScope).filter((tab) =>
    can(permissions, tab.module, 'V'),
  );
  const primaryHrefs = new Set<string>(primaryTabs.map((tab) => tab.href));

  const overflowGroups = navigationForRole(user.role, user.dataScope)
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.href !== undefined &&
          !primaryHrefs.has(item.href) &&
          can(permissions, item.module, 'V'),
      ),
    }))
    .filter((group) => group.items.length > 0);

  const canNotifications = can(permissions, 'notifications', 'V');
  const canAccount = can(permissions, 'my_account', 'V');
  const hasMore = overflowGroups.length > 0;
  const activeOnPrimary = primaryTabs.some((tab) => isActivePath(pathname, tab.href));
  const moreActive = hasMore && !activeOnPrimary;
  const compact = primaryTabs.length + (hasMore ? 1 : 0) <= 3;

  return (
    <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
      <nav
        data-tour="mobile-nav"
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-x-0 border-t border-b-0 glass-bar pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        <div
          className={cn(
            'mx-auto flex max-w-lg items-start justify-between',
            compact ? 'px-10' : 'px-2',
          )}
        >
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActivePath(pathname, tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className="flex min-w-16 flex-1 flex-col items-center gap-1 pt-2 pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span
                  className={cn(
                    'flex h-[30px] w-14 items-center justify-center rounded-[15px] transition-colors',
                    active ? 'bg-selected text-foreground' : 'text-muted-foreground',
                  )}
                >
                  <Icon className="size-[22px]" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    'max-w-full truncate text-xs leading-4',
                    active ? 'font-semibold text-primary' : 'font-medium text-muted-foreground',
                  )}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

          {hasMore ? (
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Menu lainnya"
                aria-expanded={moreOpen}
                className="flex min-w-16 flex-1 flex-col items-center gap-1 pt-2 pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span
                  className={cn(
                    'flex h-[30px] w-14 items-center justify-center rounded-[15px] transition-colors',
                    moreActive ? 'bg-selected text-primary' : 'text-muted-foreground',
                  )}
                >
                  <MenuIcon className="size-[22px]" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    'max-w-full truncate text-xs leading-4',
                    moreActive ? 'font-semibold text-primary' : 'font-medium text-muted-foreground',
                  )}
                >
                  Lainnya
                </span>
              </button>
            </SheetTrigger>
          ) : null}
        </div>
      </nav>

      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-4 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <div
          aria-hidden="true"
          className="mx-auto h-1 w-9 shrink-0 rounded-full bg-muted-foreground/35"
        />
        <SheetTitle className="text-xl leading-7 font-semibold">Lainnya</SheetTitle>
        <SheetDescription className="sr-only">Daftar modul dan pengaturan akun</SheetDescription>

        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
          {canNotifications ? (
            <Link
              href="/notifications"
              onClick={() => {
                setMoreOpen(false);
              }}
              className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
                isActivePath(pathname, '/notifications')
                  ? 'bg-selected text-primary'
                  : 'hover:bg-secondary',
              )}
            >
              <BellIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 truncate">Notifikasi</span>
            </Link>
          ) : null}
          {canAccount ? (
            <Link
              href="/akun"
              onClick={() => {
                setMoreOpen(false);
              }}
              className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
                isActivePath(pathname, '/akun') ? 'bg-selected text-primary' : 'hover:bg-secondary',
              )}
            >
              <UserRoundIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 truncate">Akun Saya</span>
            </Link>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          {overflowGroups.map((group) => (
            <div key={group.label ?? 'lainnya'} className="flex flex-col gap-1.5">
              {group.label ? (
                <p className="px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href !== undefined && isActivePath(pathname, item.href);
                  return item.href ? (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        setMoreOpen(false);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors',
                        active ? 'bg-selected text-primary' : 'hover:bg-secondary',
                      )}
                    >
                      <Icon
                        className={cn(
                          'size-5 shrink-0',
                          active ? 'text-primary' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 leading-snug">{item.label}</span>
                    </Link>
                  ) : null;
                })}
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          className="mt-2 w-full bg-card"
          disabled={logout.isPending}
          onClick={() => {
            setMoreOpen(false);
            logout.mutate();
          }}
        >
          Keluar
        </Button>
      </SheetContent>
    </Sheet>
  );
}
