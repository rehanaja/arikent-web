'use client';

import { CircleUserRoundIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSession } from '@/lib/auth/session-provider';

/** Menu akun. Profil dan keluar menyusul bersama form masuk. */
export function UserMenu() {
  const { user } = useSession();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu akun">
          <CircleUserRoundIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>
          <span className="block text-sm text-foreground">{user.fullName}</span>
          <span className="block capitalize">{user.role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>Profil (belum tersedia)</DropdownMenuItem>
        <DropdownMenuItem disabled>Keluar (belum tersedia)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
