import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Masuk' };

// Placeholder: form masuk menyusul bersama endpoint autentikasi (W-09).
export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Masuk ke Arikent ERP</h1>
        </CardTitle>
        <CardDescription>Halaman masuk belum tersedia.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild variant="outline" className="w-full">
          <Link href="/dashboard">Ke Beranda</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
