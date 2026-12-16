'use client';

import { Suspense, useMemo, useState } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { RequirePermission } from '@/components/common/require-permission';
import { StatusBadge } from '@/components/common/status-badge';

import {
  createUser,
  deleteUser,
  resetPassword,
  updateUser,
  type User,
  userKeys,
  userListQuery,
} from './api';
import { ROLE_KEYS, ROLE_LABELS, roleLabel } from '@/lib/auth/roles';

import { Grants } from './grants';
import { type Credential, TemporaryPassword } from './temporary-password';

const column = createDataColumns<User>();

function userColumns(
  onCredential: (credential: Credential) => void,
  onSelect: (user: User) => void,
) {
  return column.columns([
    column.accessor('fullName', { header: 'Nama' }),
    column.accessor('username', { header: 'Username' }),
    column.accessor('role', { header: 'Role', cell: (info) => roleLabel(info.getValue()) }),
    column.accessor('isActive', {
      header: 'Status',
      cell: (info) => (
        <StatusBadge
          tone={info.getValue() ? 'success' : 'neutral'}
          label={info.getValue() ? 'Aktif' : 'Nonaktif'}
        />
      ),
    }),
    column.display({
      id: 'actions',
      header: 'Aksi',
      meta: { align: 'right' },
      cell: (info) => {
        const user = info.row.original;
        // Akun Owner tidak dikelola lewat API.
        if (user.role === 'owner') return null;
        return (
          <div className="flex flex-wrap justify-end gap-2">
            <FormDialog
              trigger={<ActionButton aria-label={`Ubah ${user.fullName}`}>Ubah</ActionButton>}
              title="Ubah pengguna"
              fields={[
                { name: 'fullName', label: 'Nama lengkap', kind: 'text', required: true, max: 100 },
                { name: 'phone', label: 'Telepon', kind: 'tel', max: 30 },
                {
                  name: 'isActive',
                  label: 'Akun aktif',
                  kind: 'checkbox',
                  description: 'Menonaktifkan akun mengeluarkan semua sesinya.',
                },
              ]}
              initial={{
                fullName: user.fullName,
                phone: user.phone ?? '',
                isActive: user.isActive,
              }}
              submitLabel="Simpan"
              invalidate={[userKeys.all]}
              onSubmit={(values) =>
                updateUser(user.id, {
                  fullName: values.text('fullName'),
                  phone: values.text('phone'),
                  isActive: values.flag('isActive'),
                })
              }
            />
            <FormDialog
              trigger={
                <ActionButton aria-label={`Reset password ${user.fullName}`}>
                  Reset password
                </ActionButton>
              }
              title={`Reset password ${user.fullName}?`}
              description="Password lama tidak berlaku lagi."
              submitLabel="Reset"
              destructive
              successMessage="Password direset"
              invalidate={[userKeys.all]}
              onSubmit={async () => {
                const result = await resetPassword(user.id);
                onCredential({ username: user.username, password: result.temporaryPassword });
              }}
            />
            <FormDialog
              trigger={<ActionButton aria-label={`Hapus ${user.fullName}`}>Hapus</ActionButton>}
              title={`Hapus ${user.fullName}?`}
              description="Akun tidak bisa masuk lagi dan hilang dari daftar. Riwayat dan audit tetap tersimpan."
              submitLabel="Hapus"
              destructive
              successMessage="Pengguna dihapus"
              invalidate={[userKeys.all]}
              onSubmit={() => deleteUser(user.id)}
            />
            <ActionButton
              aria-label={`Hak ${user.fullName}`}
              onClick={() => {
                onSelect(user);
              }}
            >
              Hak
            </ActionButton>
          </div>
        );
      },
    }),
  ]);
}

export function UsersPage() {
  const [credential, setCredential] = useState<Credential | null>(null);
  const [selected, setSelected] = useState<User | null>(null);
  const columns = useMemo(() => userColumns(setCredential, setSelected), []);

  return (
    <RequirePermission module="user_management">
      <PageHeader
        title="User Management"
        actions={
          <FormDialog
            trigger={<ActionButton variant="default">Tambah pengguna</ActionButton>}
            title="Tambah pengguna"
            fields={[
              {
                name: 'username',
                label: 'Username',
                kind: 'text',
                required: true,
                min: 3,
                max: 60,
              },
              { name: 'fullName', label: 'Nama lengkap', kind: 'text', required: true, max: 100 },
              {
                name: 'role',
                label: 'Role',
                kind: 'select',
                required: true,
                options: ROLE_KEYS.filter((value) => value !== 'owner').map((value) => ({
                  value,
                  label: ROLE_LABELS[value],
                })),
              },
              { name: 'phone', label: 'Telepon', kind: 'tel', max: 30 },
            ]}
            submitLabel="Buat akun"
            successMessage="Akun dibuat"
            invalidate={[userKeys.all]}
            onSubmit={async (values) => {
              const phone = values.maybe('phone');
              const created = await createUser({
                username: values.text('username'),
                fullName: values.text('fullName'),
                role: values.text('role'),
                ...(phone ? { phone } : {}),
              });
              setCredential({
                username: created.user.username,
                password: created.temporaryPassword,
              });
            }}
          />
        }
      />
      <Suspense>
        <DataTable
          label="Daftar pengguna"
          columns={columns}
          getRowId={(row) => row.id}
          query={userListQuery}
        />
      </Suspense>
      {selected ? <Grants user={selected} /> : null}
      <TemporaryPassword
        credential={credential}
        onClose={() => {
          setCredential(null);
        }}
      />
    </RequirePermission>
  );
}
