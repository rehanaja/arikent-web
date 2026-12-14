import { ShieldAlertIcon } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/common/empty-state';
import { Button } from '@/components/ui/button';

/** Halaman "403". */
export function AccessDenied() {
  return (
    <div role="alert">
      <EmptyState
        as="h1"
        icon={ShieldAlertIcon}
        title="Akses ditolak"
        description="Akun Anda tidak punya hak untuk membuka halaman ini. Hubungi administrator bila seharusnya bisa."
        action={
          <Button asChild>
            <Link href="/dashboard">Ke Beranda</Link>
          </Button>
        }
      />
    </div>
  );
}
