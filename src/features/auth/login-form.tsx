'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { safeNextPath } from '@/lib/auth/redirect';
import { replaceLocation } from '@/lib/auth/replace-location';
import { applyServerErrors } from '@/lib/form';

import { login } from './api';

const schema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });

export function LoginForm({ next }: { next?: string | undefined }) {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });
  // 401 di sini berarti username/password salah, bukan sesi berakhir.
  const signIn = useMutation({
    mutationFn: login,
    meta: { errorToast: false, authRedirect: false },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await signIn.mutateAsync(values);
      // Muat ulang penuh agar tidak ada cache dari sesi sebelumnya.
      replaceLocation(safeNextPath(next));
    } catch (error) {
      applyServerErrors(form, error, { hideRequestId: true });
    }
  });

  return (
    <form noValidate onSubmit={(event) => void onSubmit(event)}>
      <FieldGroup>
        <FormInput
          control={form.control}
          name="username"
          label="Identitas akun"
          placeholder="Masukkan identitas akun"
          autoComplete="username"
          autoCapitalize="none"
        />
        <FormInput
          control={form.control}
          name="password"
          label="Kata sandi"
          placeholder="Masukkan kata sandi"
          type="password"
          autoComplete="current-password"
        />
        <FormRootError control={form.control} />
        <div className="flex flex-col items-center gap-3">
          <SubmitButton control={form.control} pendingLabel="Memeriksa…" className="w-full">
            Masuk
          </SubmitButton>
          <Button asChild variant="ghost">
            <Link href="/pemulihan">Pulihkan akses</Link>
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
