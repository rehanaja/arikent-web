'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { ValidationMessage } from '@/components/common/validation-message';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { ErrorCode, isApiError } from '@/lib/api';
import { safeNextPath } from '@/lib/auth/redirect';
import { replaceLocation } from '@/lib/auth/replace-location';
import { applyServerErrors } from '@/lib/form';

import { login } from './api';

const schema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });

/** `invalid`: kredensial ditolak. `inactive`: API menyatakan akun tidak boleh masuk (403). */
type Notice = 'invalid' | 'inactive';

const NOTICE_MESSAGES: Record<Notice, string> = {
  invalid:
    'Identitas akun atau kata sandi tidak sesuai. Setelah 5 kali gagal berturut-turut, akun dikunci 15 menit atau sampai dibuka Owner.',
  inactive: 'Akun ini nonaktif dan tidak dapat masuk. Hubungi Owner.',
};

const EXPIRED_MESSAGE =
  'Demi keamanan, sesi Anda berakhir otomatis karena tidak aktif. Masuk kembali untuk melanjutkan pekerjaan; data yang belum disimpan tidak tersimpan.';

export function LoginForm({
  next,
  expired = false,
}: {
  next?: string | undefined;
  /** Datang dari sesi yang berakhir: tampilkan peringatan dan tombol "Masuk kembali". */
  expired?: boolean;
}) {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });
  const [notice, setNotice] = useState<Notice | null>(null);
  // 401 di sini berarti username/password salah, bukan sesi berakhir.
  const signIn = useMutation({
    mutationFn: login,
    meta: { errorToast: false, authRedirect: false },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setNotice(null);
    try {
      await signIn.mutateAsync(values);
      // Muat ulang penuh agar tidak ada cache dari sesi sebelumnya.
      replaceLocation(safeNextPath(next));
    } catch (error) {
      const code = isApiError(error) ? error.code : null;
      if (code === ErrorCode.UNAUTHENTICATED) {
        setNotice('invalid');
        form.resetField('password');
        form.setError('password', { type: 'server', message: 'Periksa kembali kata sandi Anda.' });
        form.setFocus('password');
      } else if (code === ErrorCode.FORBIDDEN) {
        setNotice('inactive');
      } else {
        applyServerErrors(form, error, { hideRequestId: true });
      }
    }
  });

  // Hanya kegagalan dan sesi berakhir yang mengarahkan ke Owner untuk reset.
  const showReset = notice === 'invalid' || (expired && notice === null);

  return (
    <>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-6">
        {notice ? (
          <ValidationMessage tone="error">{NOTICE_MESSAGES[notice]}</ValidationMessage>
        ) : expired ? (
          <ValidationMessage tone="warning">{EXPIRED_MESSAGE}</ValidationMessage>
        ) : null}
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
        </FieldGroup>
        <div className="flex flex-col items-center gap-3">
          <SubmitButton control={form.control} pendingLabel="Memeriksa…" className="w-full">
            {expired ? 'Masuk kembali' : 'Masuk'}
          </SubmitButton>
          <Button asChild variant="ghost">
            <Link href="/pemulihan">Pulihkan akses</Link>
          </Button>
        </div>
      </form>
      <p className="border-t border-border pt-4 text-center text-xs leading-4 text-muted-foreground">
        {showReset ? 'Lupa kata sandi? Hubungi Owner untuk reset. ' : null}
        Akun dibuat dan dikelola oleh Owner. Aplikasi online-only — koneksi internet diperlukan.
      </p>
    </>
  );
}
