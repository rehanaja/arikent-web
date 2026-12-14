'use client';

import { toast } from 'sonner';

import { PageHeader } from '@/components/common/page-header';
import { Section } from '@/components/common/section';
import { ChangePasswordForm } from '@/features/auth';
import { useSession } from '@/lib/auth';

import { GrantsCard } from './grants-card';
import { RecoveryEmailCard } from './recovery-email-card';
import { SessionsCard } from './sessions-card';
import { ThemeCard } from './theme-card';

export function AccountPage() {
  const { user } = useSession();

  return (
    <>
      <PageHeader title="Akun Saya" description={`${user.fullName} · ${user.username}`} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Section title="Ganti password" description="Sesi lain akan dikeluarkan.">
          <ChangePasswordForm
            onChanged={() => {
              toast.success('Password diganti');
            }}
          />
        </Section>
        <ThemeCard />
        <GrantsCard />
        {user.role === 'owner' ? <RecoveryEmailCard /> : null}
      </div>
      <SessionsCard />
    </>
  );
}
