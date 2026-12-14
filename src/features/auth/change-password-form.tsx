'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { FieldGroup } from '@/components/ui/field';
import { applyServerErrors } from '@/lib/form';

import { changePassword } from './api';
import { newPassword, PASSWORD_HINT, passwordMismatch } from './password-schema';

const schema = z
  .object({ currentPassword: z.string().min(1), newPassword, confirmation: z.string().min(1) })
  .refine((value) => value.newPassword === value.confirmation, passwordMismatch);

export function ChangePasswordForm({ onChanged }: { onChanged: () => unknown }) {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmation: '' },
  });
  const change = useMutation({ mutationFn: changePassword, meta: { errorToast: false } });

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword: next }) => {
    try {
      await change.mutateAsync({ currentPassword, newPassword: next });
      form.reset();
      await onChanged();
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)}>
      <FieldGroup>
        <FormInput
          control={form.control}
          name="currentPassword"
          label="Password saat ini"
          type="password"
          autoComplete="current-password"
        />
        <FormInput
          control={form.control}
          name="newPassword"
          label="Password baru"
          type="password"
          autoComplete="new-password"
          description={PASSWORD_HINT}
        />
        <FormInput
          control={form.control}
          name="confirmation"
          label="Ulangi password baru"
          type="password"
          autoComplete="new-password"
        />
        <FormRootError control={form.control} />
        <SubmitButton control={form.control}>Ganti password</SubmitButton>
      </FieldGroup>
    </form>
  );
}
