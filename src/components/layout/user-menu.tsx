'use client';

import { CircleUserRoundIcon } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Placeholder menu akun; data pengguna dan keluar menyusul bersama autentikasi (W-09). */
export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu akun">
          <CircleUserRoundIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>Belum masuk</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/login">Masuk</Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled>Profil (belum tersedia)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
