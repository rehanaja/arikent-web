import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { AuthCard, LoginForm } from '@/features/auth';
import { authMode } from '@/lib/auth/mode';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <AuthCard title="Masuk ke Arikent ERP">
      <LoginForm next={typeof next === 'string' ? next : undefined} />
      {authMode === 'dev' ? (
        <Button asChild variant="outline" className="mt-3 w-full">
          <Link href="/dashboard">Ke Beranda (mode dev)</Link>
        </Button>
      ) : null}
    </AuthCard>
  );
}
