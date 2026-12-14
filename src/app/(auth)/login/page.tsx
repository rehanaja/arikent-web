import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { authMode } from '@/lib/auth/mode';

export const metadata: Metadata = { title: 'Masuk' };

// Placeholder. Form masuk nantinya mengarahkan ke `safeNextPath(searchParams.next)`.
export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Masuk ke Arikent ERP</h1>
        </CardTitle>
        <CardDescription>Form masuk belum tersedia.</CardDescription>
      </CardHeader>
      {authMode === 'dev' ? (
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href="/dashboard">Ke Beranda</Link>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}
