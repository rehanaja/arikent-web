'use client';

import { ChevronDownIcon, DownloadIcon, ShareIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { usePwaInstall } from '@/components/providers/pwa-provider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout } from '@/features/auth';
import { can } from '@/lib/auth/permissions';
import { roleLabel } from '@/lib/auth/roles';
import { useSession } from '@/lib/auth/session-provider';

/** Inisial 2 huruf dari nama lengkap (Figma "Data/Avatar" 3:162). */
function initialsOf(fullName: string): string {
  const [first, second] = fullName.trim().split(/\s+/).filter(Boolean);
  if (!first) return 'AK';
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

/** Menu akun: avatar inisial, Akun Saya, pasang PWA, dan keluar. */
export function UserMenu() {
  const { user, permissions } = useSession();
  const logout = useLogout();
  const { canPromptInstall, isIosInstallable, promptInstall } = usePwaInstall();
  const [iosHelpOpen, setIosHelpOpen] = useState(false);
  const initials = initialsOf(user.fullName);
  const canAccount = can(permissions, 'my_account', 'V');
  const showInstall = canPromptInstall || isIosInstallable;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            data-tour="user-menu"
            aria-label="Menu akun"
            className="h-11 gap-2 px-1.5 sm:px-2"
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium text-muted-foreground"
            >
              {initials}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block max-w-32 truncate text-xs font-medium text-foreground">
                {user.fullName}
              </span>
              <span className="block max-w-32 truncate text-[11px] text-muted-foreground">
                {roleLabel(user.role)}
              </span>
            </span>
            <ChevronDownIcon
              className="hidden size-4 text-muted-foreground sm:block"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuLabel>
            <span className="block text-sm text-foreground">{user.fullName}</span>
            <span className="block">{roleLabel(user.role)}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {canAccount ? (
            <DropdownMenuItem asChild>
              <Link href="/akun">Akun Saya</Link>
            </DropdownMenuItem>
          ) : null}
          {showInstall ? (
            <DropdownMenuItem
              onSelect={() => {
                if (canPromptInstall) {
                  void promptInstall();
                } else {
                  setIosHelpOpen(true);
                }
              }}
            >
              <DownloadIcon className="mr-2 size-4" aria-hidden="true" />
              Pasang Aplikasi
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            disabled={logout.isPending}
            onSelect={() => {
              logout.mutate();
            }}
          >
            Keluar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={iosHelpOpen} onOpenChange={setIosHelpOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pasang Arikent ERP di iPhone / iPad</DialogTitle>
            <DialogDescription>
              Ikuti langkah berikut di Safari agar Arikent ERP dapat dibuka langsung dari Layar
              Utama:
            </DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground">
            <li>
              Ketuk ikon <ShareIcon className="mx-1 inline size-4 align-text-bottom" />{' '}
              <strong>Bagikan (Share)</strong> di bilah bawah Safari.
            </li>
            <li>
              Pilih menu <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
            </li>
            <li>
              Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
            </li>
          </ol>
        </DialogContent>
      </Dialog>
    </>
  );
}
