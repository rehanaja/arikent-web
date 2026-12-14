'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { applyServerErrors } from '@/lib/form';

import { accountKeys, recoveryEmailQuery, resendVerification, saveRecoveryEmail } from './api';

const schema = z.object({ email: z.email(), currentPassword: z.string().min(1) });

function EmailForm({ email }: { email: string | null }) {
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: email ?? '', currentPassword: '' },
  });
  const save = useMutation({ mutationFn: saveRecoveryEmail, meta: { errorToast: false } });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(values);
      form.resetField('currentPassword');
      toast.success('Tautan verifikasi dikirim ke email');
      await queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)}>
      <FieldGroup>
        <FormInput control={form.control} name="email" label="Email pemulihan" type="email" />
        <FormInput
          control={form.control}
          name="currentPassword"
          label="Password saat ini"
          type="password"
          autoComplete="current-password"
        />
        <FormRootError control={form.control} />
        <SubmitButton control={form.control}>Simpan email</SubmitButton>
      </FieldGroup>
    </form>
  );
}

export function RecoveryEmailCard() {
  const recovery = useQuery(recoveryEmailQuery);
  const resend = useMutation({
    mutationFn: resendVerification,
    onSuccess: () => toast.success('Tautan verifikasi dikirim ulang'),
  });

  return (
    <Section title="Email pemulihan" description="Dipakai bila password Owner terlupa.">
      <QueryState query={recovery}>
        {({ email, verified, mailAvailable }) => (
          <>
            {email ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>{email}</span>
                <StatusBadge
                  tone={verified ? 'success' : 'neutral'}
                  label={verified ? 'Terverifikasi' : 'Menunggu verifikasi'}
                />
                {verified || !mailAvailable ? null : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={resend.isPending}
                    onClick={() => {
                      resend.mutate();
                    }}
                  >
                    Kirim ulang
                  </Button>
                )}
              </div>
            ) : null}
            {mailAvailable ? (
              <EmailForm email={email} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Server email belum dikonfigurasi. Pemulihan hanya bisa lewat terminal.
              </p>
            )}
          </>
        )}
      </QueryState>
    </Section>
  );
}
