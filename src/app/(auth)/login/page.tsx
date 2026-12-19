import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { LoginCard, LoginForm } from '@/features/auth';
import { authMode } from '@/lib/auth/mode';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <>
      <LoginCard>
        <LoginForm next={typeof next === 'string' ? next : undefined} />
      </LoginCard>
      {authMode === 'dev' ? (
        <Button asChild variant="outline" className="mt-3 w-full">
          <Link href="/dashboard">Ke Beranda (mode dev)</Link>
        </Button>
      ) : null}
    </>
  );
}
