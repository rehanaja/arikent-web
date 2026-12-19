import type { Metadata } from 'next';

import { LoginCard, LoginForm } from '@/features/auth';
import { SESSION_EXPIRED } from '@/lib/auth/redirect';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; sesi?: string | string[] }>;
}) {
  const { next, sesi } = await searchParams;
  const expired = sesi === SESSION_EXPIRED;

  return (
    <LoginCard expired={expired}>
      <LoginForm next={typeof next === 'string' ? next : undefined} expired={expired} />
    </LoginCard>
  );
}
