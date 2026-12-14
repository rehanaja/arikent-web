'use client';

// Contoh pola form (W-06); dipindah/dihapus saat form bisnis pertama masuk.
// Server dipalsukan di sini agar pemetaan error bisa dicoba tanpa arikent-api.
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

import { FormInput } from '@/components/common/form/form-input';
import { FormRootError } from '@/components/common/form/form-root-error';
import { SubmitButton } from '@/components/common/form/submit-button';
import { FieldGroup } from '@/components/ui/field';
import { ApiError, ErrorCode } from '@/lib/api';
import { applyServerErrors } from '@/lib/form';

const schema = z.object({
  name: z.string().min(1),
  email: z.email(),
  items: z.array(z.object({ qty: z.coerce.number().int().min(1) })),
});

type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

async function fakeSave(values: Output): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 800));
  const base = { status: 400, requestId: 'demo-123' };
  if (values.name === 'server') {
    throw new ApiError({
      ...base,
      code: ErrorCode.VALIDATION_FAILED,
      message: 'Data tidak valid',
      details: [
        { field: 'items[0].qty', constraints: { max: 'Stok tidak mencukupi' } },
        { field: 'kodeInternal', constraints: { isDefined: 'wajib diisi' } },
      ],
    });
  }
  if (values.email === 'dipakai@contoh.id') {
    throw new ApiError({
      ...base,
      status: 409,
      code: ErrorCode.CONFLICT,
      message: 'Data sudah ada',
      details: { fields: ['email'] },
    });
  }
}

export function DemoForm() {
  const form = useForm<Values, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', items: [{ qty: 1 }] },
  });
  const save = useMutation({ mutationFn: fakeSave, meta: { errorToast: false } });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(values);
      toast.success('Data berhasil disimpan');
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
    >
      <FieldGroup>
        <FormInput control={form.control} name="name" label="Nama" autoComplete="name" />
        <FormInput
          control={form.control}
          name="email"
          label="Email"
          type="email"
          description="Coba dipakai@contoh.id untuk konflik."
        />
        <FormInput
          control={form.control}
          name="items.0.qty"
          label="Jumlah"
          type="number"
          inputMode="numeric"
          description="Isi nama dengan kata server untuk error validasi dari server."
        />
        <FormRootError control={form.control} />
        <SubmitButton control={form.control} className="self-start">
          Simpan
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
