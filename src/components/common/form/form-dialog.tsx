'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { type Control, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { applyServerErrors } from '@/lib/form';

import { DynamicField } from './dynamic-field';
import { defaultValues, type FieldSpec, fieldsSchema, FormValues, type RawValues } from './fields';
import { FormRootError } from './form-root-error';
import { SubmitButton } from './submit-button';

interface DialogFormProps {
  fields?: FieldSpec[];
  initial?: Parameters<typeof defaultValues>[1];
  submitLabel: string;
  destructive?: boolean;
  /** Query yang harus dimuat ulang setelah berhasil. */
  invalidate: QueryKey[];
  successMessage?: string;
  onSubmit: (values: FormValues) => Promise<unknown>;
}

function DialogForm({
  fields = [],
  initial,
  submitLabel,
  destructive,
  invalidate,
  successMessage = 'Tersimpan',
  onSubmit,
  onDone,
}: DialogFormProps & { onDone: () => void }) {
  const queryClient = useQueryClient();
  const form = useForm<RawValues>({
    resolver: zodResolver(fieldsSchema(fields)),
    defaultValues: defaultValues(fields, initial),
  });
  // Error ditampilkan di form, jadi toast global dimatikan.
  const save = useMutation({ mutationFn: onSubmit, meta: { errorToast: false } });

  const submit = form.handleSubmit(async () => {
    try {
      // `getValues` menyimpan File apa adanya; hasil resolver tidak dipakai.
      await save.mutateAsync(new FormValues(form.getValues()));
    } catch (error) {
      applyServerErrors(form, error);
      return;
    }
    toast.success(successMessage);
    onDone();
    await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // Dialog bisa berada di dalam form lain; jangan ikut mengirimnya.
        event.stopPropagation();
        void submit(event);
      }}
    >
      <FieldGroup>
        {fields.map((spec) => (
          <DynamicField key={spec.name} spec={spec} control={form.control as unknown as Control} />
        ))}
        <FormRootError control={form.control} />
        <SubmitButton control={form.control} variant={destructive ? 'destructive' : 'default'}>
          {submitLabel}
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}

/**
 * Tombol yang membuka dialog berisi form (atau konfirmasi bila tanpa `fields`). Form dipasang
 * saat dialog dibuka sehingga nilai awalnya selalu yang terbaru.
 */
export function FormDialog({
  trigger,
  title,
  description,
  ...form
}: DialogFormProps & { trigger: ReactNode; title: string; description?: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={description ? undefined : 'sr-only'}>
            {description ?? title}
          </DialogDescription>
        </DialogHeader>
        <DialogForm
          {...form}
          onDone={() => {
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Tombol kecil pembuka aksi pada halaman detail atau baris tabel. */
export function ActionButton({
  children,
  ...props
}: React.ComponentProps<typeof Button> & { children: ReactNode }) {
  return (
    <Button variant="outline" size="sm" {...props}>
      {children}
    </Button>
  );
}
