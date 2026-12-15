'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { applyServerErrors } from '@/lib/form';

import { requestRecovery, resetPassword, verifyRecoveryEmail } from './api';
import { AuthCard } from './auth-card';
import { newPassword, PASSWORD_HINT, passwordMismatch } from './password-schema';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
  };
};

/** Token dari fragmen `#token=…` pada tautan email; fragmen tidak terkirim ke server. */
function useToken(): string | null | undefined {
  const token = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.hash.slice(1)).get('token'),
    () => undefined,
  );
  // Disimpan agar tampilan tidak berubah setelah token dihapus dari alamat.
  const [kept, setKept] = useState<string | null>(null);
  if (token && token !== kept) setKept(token);
  return token === null ? kept : token;
}

/** Token sekali pakai tidak perlu tertinggal di address bar dan riwayat. */
const clearToken = () => {
  window.history.replaceState(null, '', window.location.pathname);
};

const backToLogin = (
  <Button asChild variant="link" className="w-full">
    <Link href="/login">Kembali ke halaman masuk</Link>
  </Button>
);

function RequestForm() {
  const schema = z.object({ username: z.string().trim().min(1) });
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { username: '' },
  });
  const send = useMutation({
    mutationFn: requestRecovery,
    meta: { errorToast: false, authRedirect: false },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await send.mutateAsync(values);
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  if (send.isSuccess) {
    return (
      <AuthCard
        title="Periksa email Anda"
        description="Bila akun itu punya email pemulihan terverifikasi, tautan atur ulang sudah dikirim dan berlaku 30 menit."
      >
        {backToLogin}
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Pemulihan akun Owner"
      description="Karyawan lain: minta Owner mengatur ulang password lewat User Management."
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        <FieldGroup>
          <FormInput
            control={form.control}
            name="username"
            label="Username"
            autoComplete="username"
            autoCapitalize="none"
          />
          <FormRootError control={form.control} />
          <SubmitButton control={form.control} pendingLabel="Mengirim…">
            Kirim tautan
          </SubmitButton>
          {backToLogin}
        </FieldGroup>
      </form>
    </AuthCard>
  );
}

function ResetForm({ token }: { token: string }) {
  const schema = z
    .object({ newPassword, confirmation: z.string().min(1) })
    .refine((value) => value.newPassword === value.confirmation, passwordMismatch);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmation: '' },
  });
  const reset = useMutation({
    mutationFn: resetPassword,
    meta: { errorToast: false, authRedirect: false },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await reset.mutateAsync({ token, newPassword: values.newPassword });
      clearToken();
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  if (reset.isSuccess) {
    return (
      <AuthCard title="Password diganti" description="Semua sesi lama sudah dikeluarkan.">
        {backToLogin}
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Atur ulang password">
      <form noValidate onSubmit={(event) => void onSubmit(event)}>
        <FieldGroup>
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
          <SubmitButton control={form.control}>Simpan password</SubmitButton>
          {backToLogin}
        </FieldGroup>
      </form>
    </AuthCard>
  );
}

/** `/pemulihan`: minta tautan, atau atur password bila dibuka dari tautan email. */
export function Recovery() {
  const token = useToken();
  if (token === undefined) return null;
  return token ? <ResetForm token={token} /> : <RequestForm />;
}

/** `/pemulihan/verifikasi`: konfirmasi eksplisit agar pemindai tautan email tidak memakainya. */
export function VerifyRecoveryEmail() {
  const token = useToken();
  const verify = useMutation({
    mutationFn: verifyRecoveryEmail,
    meta: { errorToast: false, authRedirect: false },
  });

  if (token === undefined) return null;
  if (verify.isSuccess) {
    return (
      <AuthCard title="Email terverifikasi" description="Email ini bisa dipakai untuk pemulihan.">
        {backToLogin}
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Verifikasi email pemulihan"
      description={token ? 'Tekan tombol untuk mengonfirmasi email ini.' : 'Tautan tidak lengkap.'}
    >
      {verify.isError ? (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {verify.error.message}
        </p>
      ) : null}
      {token ? (
        <Button
          className="w-full"
          disabled={verify.isPending}
          onClick={() => {
            verify.mutate({ token }, { onSuccess: clearToken });
          }}
        >
          Verifikasi email
        </Button>
      ) : null}
      {backToLogin}
    </AuthCard>
  );
}
