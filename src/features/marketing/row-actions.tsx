'use client';

import type { ReactNode } from 'react';

import type { FieldSpec, FormValues, RawValue } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { useCan } from '@/lib/auth';

import { marketingKeys } from './api';

/** Tombol Ubah dan Hapus yang sama untuk semua jenis rencana marketing. */
export function RowActions({
  name,
  fields,
  initial,
  update,
  remove,
  detail,
}: {
  name: string;
  fields: FieldSpec[];
  initial: Record<string, RawValue | number | undefined>;
  update: (values: FormValues) => Promise<unknown>;
  remove: () => Promise<unknown>;
  detail?: ReactNode;
}) {
  const canEdit = useCan('marketing', 'E');
  const canDelete = useCan('marketing', 'D');
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {detail}
      {canEdit ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Ubah ${name}`}>Ubah</ActionButton>}
          title="Ubah"
          fields={fields}
          initial={initial}
          submitLabel="Simpan"
          invalidate={[marketingKeys.all]}
          onSubmit={update}
        />
      ) : null}
      {canDelete ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Hapus ${name}`}>Hapus</ActionButton>}
          title={`Hapus ${name}?`}
          submitLabel="Hapus"
          destructive
          successMessage="Dihapus"
          invalidate={[marketingKeys.all]}
          onSubmit={remove}
        />
      ) : null}
    </div>
  );
}
