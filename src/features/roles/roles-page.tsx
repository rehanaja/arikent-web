'use client';

import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { moduleLabel } from '@/config/navigation';
import { ACTION_LABELS } from '@/lib/auth/labels';
import { MODULE_KEYS, type ModuleKey } from '@/lib/auth/permissions';
import { useCan } from '@/lib/auth';

import { type User, userListQuery } from '../users/api';
import { Grants } from '../users/grants';
import { ROLE_KEYS, ROLE_LABELS, roleLabel } from '@/lib/auth/roles';

import { roleActions } from './matrix';

function ActionCell({ module, role }: { module: ModuleKey; role: (typeof ROLE_KEYS)[number] }) {
  const actions = roleActions(module, role);
  if (actions.length === 0) {
    return (
      <span className="text-muted-foreground" aria-label="Tidak ada akses">
        –
      </span>
    );
  }
  return (
    <span
      className="font-mono tracking-wider"
      aria-label={actions.map((action) => ACTION_LABELS[action]).join(', ')}
    >
      {actions.join(' ')}
    </span>
  );
}

function MatrixSection() {
  return (
    <Section
      title="Hak akses per role"
      description="V Lihat, C Tambah, E Ubah, D Hapus, A Setujui, X Ekspor. Matriks ini tetap dan hanya dapat diubah pengembang; untuk kebutuhan khusus, berikan hak tambahan di bawah."
    >
      <ListTable
        label="Matriks hak akses per role"
        rows={[...MODULE_KEYS]}
        rowKey={(module) => module}
        columns={[
          { header: 'Modul', cell: (module) => moduleLabel(module) },
          ...ROLE_KEYS.map((role) => ({
            header: ROLE_LABELS[role],
            cell: (module: ModuleKey) => <ActionCell module={module} role={role} />,
          })),
        ]}
      />
    </Section>
  );
}

function UserGrantsSection() {
  const selectId = useId();
  const users = useQuery(userListQuery({ page: 1, limit: 100 }));
  const [selectedId, setSelectedId] = useState('');
  const canGrant = useCan('role_permission', 'E');

  return (
    <Section
      title="Hak tambahan per pengguna"
      description="Hak di luar role untuk satu pengguna. Modul administrasi tidak bisa didelegasikan."
    >
      <QueryState query={users}>
        {(data) => {
          const candidates = data.items.filter((user) => user.role !== 'owner');
          const selected: User | undefined = candidates.find((user) => user.id === selectedId);
          return (
            <div className="flex flex-col gap-4">
              <div className="flex max-w-sm flex-col gap-1.5">
                <label htmlFor={selectId} className="text-sm font-medium">
                  Pengguna
                </label>
                <select
                  id={selectId}
                  value={selectedId}
                  onChange={(event) => {
                    setSelectedId(event.target.value);
                  }}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Pilih pengguna</option>
                  {candidates.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({roleLabel(user.role)})
                    </option>
                  ))}
                </select>
              </div>
              {selected ? (
                canGrant ? (
                  <Grants user={selected} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Anda tidak punya hak mengubah hak tambahan.
                  </p>
                )
              ) : null}
            </div>
          );
        }}
      </QueryState>
    </Section>
  );
}

export function RolesPage() {
  return (
    <RequirePermission module="role_permission">
      <PageHeader
        title="Role & Permission"
        description="Hak akses setiap role dan hak tambahan untuk pengguna."
      />
      <MatrixSection />
      <UserGrantsSection />
    </RequirePermission>
  );
}
