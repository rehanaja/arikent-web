import type { Metadata } from 'next';

import { LoginCard, LoginForm } from '@/features/auth';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <LoginCard>
      <LoginForm next={typeof next === 'string' ? next : undefined} />
    </LoginCard>
  );
}
