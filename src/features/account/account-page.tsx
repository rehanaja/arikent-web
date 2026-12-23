'use client';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/page-header';
import { Section } from '@/components/common/section';
import { ChangePasswordForm } from '@/features/auth';
import { useSession } from '@/lib/auth';

import { accountKeys } from './api';
import { GrantsCard } from './grants-card';
import { HelpPreferenceCard } from './help-preference-card';
import { PushNotificationsCard } from './push-notifications-card';
import { RecoveryEmailCard } from './recovery-email-card';
import { SessionsCard } from './sessions-card';
import { ThemeCard } from './theme-card';

export function AccountPage() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return (
    <>
      <PageHeader title="Akun Saya" description={`${user.fullName} · ${user.username}`} />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Section title="Ganti password" description="Sesi lain akan dikeluarkan.">
          <ChangePasswordForm
            onChanged={() => {
              toast.success('Password diganti');
              // Sesi lain sudah dicabut server.
              void queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
            }}
          />
        </Section>
        <ThemeCard />
        <HelpPreferenceCard />
        <PushNotificationsCard />
        <GrantsCard />
        {user.role === 'owner' ? <RecoveryEmailCard /> : null}
      </div>
      <SessionsCard />
    </>
  );
}
