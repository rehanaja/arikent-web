'use client';

import { ChevronLeftIcon, MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { AppBreadcrumbs } from '@/components/layout/app-breadcrumbs';
import { GlobalSearchButton } from '@/components/layout/global-search';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { UserMenu } from '@/components/layout/user-menu';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { findRouteMeta } from '@/config/navigation';
import { HelpButton, SpotlightTourProvider } from '@/features/help';
import { NotificationBell } from '@/features/notifications';
import { useSession } from '@/lib/auth/session-provider';
import { cn } from '@/lib/utils';

/**
 * Kerangka halaman aplikasi (Figma Desktop 05-Navigation & Mobile M01):
 * - Desktop (≥ lg): sidebar kaca + topbar melayang + breadcrumb + konten.
 * - Mobile (< lg): app bar penuh (judul/kembali, lonceng, avatar) + konten + bottom navigation bar.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const { user } = useSession();
  const { title, parentHref } = findRouteMeta(usePathname(), user.role, user.dataScope);

  return (
    <TooltipProvider>
      <SpotlightTourProvider>
        <a
          href="#konten"
          className="sr-only rounded-md bg-card p-3 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Lewati ke konten
        </a>
        <div className="flex min-h-dvh flex-col lg:flex-row lg:gap-3 lg:p-3">
          <aside
            data-tour="sidebar-nav"
            className={cn(
              'sticky top-3 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col gap-3 overflow-y-auto rounded-xl glass-bar p-3 lg:flex print:hidden',
              collapsed ? 'w-18' : 'w-68',
            )}
          >
            <div
              className={cn(
                'flex items-center gap-2.5 py-1',
                collapsed ? 'justify-center' : 'px-2',
              )}
            >
              <BrandLogo size="sm" />
              {collapsed ? (
                <span className="sr-only">Arikent ERP</span>
              ) : (
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold">Arikent ERP</p>
                  <p className="truncate text-[11px] text-muted-foreground">Music Entertainment</p>
                </div>
              )}
            </div>
            <SidebarNav collapsed={collapsed} />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-x-0 border-t-0 border-b glass-bar pr-2 pl-4 lg:top-3 lg:h-16 lg:gap-2 lg:rounded-xl lg:border lg:px-3 print:hidden">
              {parentHref ? (
                <Button
                  asChild
                  variant="ghost"
                  size="icon"
                  className="-ml-3 size-11 lg:hidden"
                  aria-label={`Kembali ke ${title}`}
                >
                  <Link href={parentHref}>
                    <ChevronLeftIcon className="size-5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="icon"
                className="hidden lg:inline-flex"
                aria-label={collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
                aria-expanded={!collapsed}
                onClick={toggleCollapsed}
              >
                <MenuIcon aria-hidden="true" />
              </Button>
              <p
                className={cn(
                  'min-w-0 flex-1 truncate font-semibold lg:text-base',
                  parentHref ? 'text-base leading-6' : 'text-xl leading-7',
                )}
              >
                {title}
              </p>
              <GlobalSearchButton />
              <HelpButton />
              <NotificationBell />
              <div className="hidden sm:block">
                <ThemeToggle />
              </div>
              <UserMenu />
            </header>

            <div className="hidden lg:block print:hidden">
              <AppBreadcrumbs />
            </div>
            <main
              id="konten"
              tabIndex={-1}
              className="flex flex-col gap-3 px-4 pt-1 pb-24 outline-none lg:p-0 print:p-0"
            >
              {children}
            </main>
          </div>
        </div>
        <MobileBottomNav />
      </SpotlightTourProvider>
    </TooltipProvider>
  );
}
