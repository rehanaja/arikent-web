'use client';

import { BellIcon, MenuIcon, SearchIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { type ReactNode, useState } from 'react';

import { ThemeToggle } from '@/components/common/theme-toggle';
import { AppBreadcrumbs } from '@/components/layout/app-breadcrumbs';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { UserMenu } from '@/components/layout/user-menu';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { TooltipProvider } from '@/components/ui/tooltip';
import { findNavEntry } from '@/config/navigation';
import { cn } from '@/lib/utils';

// Ikon header yang fiturnya belum ada: tampil redup tanpa isian.
const pendingAction = 'disabled:not-aria-busy:bg-transparent disabled:opacity-45';

/** Kerangka halaman aplikasi: sidebar (≥ lg) atau drawer, header, breadcrumb, konten. */
export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const title = findNavEntry(usePathname())?.item.label ?? 'Arikent ERP';

  return (
    <TooltipProvider>
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <a
          href="#konten"
          className="sr-only rounded-md bg-card p-3 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Lewati ke konten
        </a>
        <div className="flex min-h-dvh gap-3 p-3">
          <aside
            className={cn(
              'sticky top-3 hidden h-[calc(100dvh-1.5rem)] shrink-0 flex-col gap-3 overflow-y-auto rounded-xl glass-bar p-3 lg:flex',
              collapsed ? 'w-18' : 'w-68',
            )}
          >
            <p className={cn('text-base font-semibold', collapsed ? 'text-center' : 'px-3')}>
              {collapsed ? (
                <abbr title="Arikent" className="no-underline">
                  A
                </abbr>
              ) : (
                'ARIKENT'
              )}
            </p>
            <SidebarNav collapsed={collapsed} />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <header className="sticky top-3 z-40 flex h-16 items-center gap-2 rounded-xl glass-bar px-3">
              {/* SheetTrigger: fokus kembali ke tombol ini saat drawer ditutup. */}
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
                  <MenuIcon aria-hidden="true" />
                </Button>
              </SheetTrigger>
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
              <p className="min-w-0 flex-1 truncate text-base font-semibold">{title}</p>
              <Button
                variant="ghost"
                size="icon"
                className={cn('hidden sm:inline-flex', pendingAction)}
                aria-label="Pencarian (belum tersedia)"
                disabled
              >
                <SearchIcon aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={pendingAction}
                aria-label="Notifikasi (belum tersedia)"
                disabled
              >
                <BellIcon aria-hidden="true" />
              </Button>
              <ThemeToggle />
              <UserMenu />
            </header>

            <AppBreadcrumbs />
            <main id="konten" tabIndex={-1} className="flex flex-col gap-3 outline-none">
              {children}
            </main>
          </div>
        </div>

        <SheetContent side="left" className="gap-3 overflow-y-auto p-3">
          <SheetTitle className="px-3 pt-2 text-base font-semibold">ARIKENT</SheetTitle>
          <SheetDescription className="sr-only">Menu utama aplikasi</SheetDescription>
          <SidebarNav
            onNavigate={() => {
              setDrawerOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  );
}
