'use client';

import { useQuery } from '@tanstack/react-query';

import { zonedIso } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { moduleLabel } from '@/config/navigation';
import { ACTION_LABELS, ACTION_ORDER } from '@/lib/auth/labels';
import { type Action, MODULE_KEYS } from '@/lib/auth/permissions';
import { formatDateTime } from '@/lib/format';

import {
  createGrant,
  type GrantAction,
  type GrantModule,
  revokeGrant,
  type User,
  userGrantsQuery,
  userKeys,
} from './api';

/** Modul administrasi tidak bisa didelegasikan. */
const NOT_DELEGABLE = new Set(['user_management', 'role_permission', 'settings', 'audit_log']);

/** `canAdd` false menyembunyikan tombol tambah, mis. bila form grant ada di tempat lain. */
export function Grants({ user, canAdd = true }: { user: User; canAdd?: boolean }) {
  const grants = useQuery(userGrantsQuery(user.id));
  return (
    <Section
      title={`Hak tambahan ${user.fullName}`}
      actions={
        canAdd ? (
          <FormDialog
            trigger={<ActionButton>Tambah hak</ActionButton>}
            title="Tambah hak"
            fields={[
              {
                name: 'module',
                label: 'Modul',
                kind: 'select',
                required: true,
                options: MODULE_KEYS.filter((key) => !NOT_DELEGABLE.has(key)).map((key) => ({
                  value: key,
                  label: moduleLabel(key),
                })),
              },
              {
                name: 'action',
                label: 'Aksi',
                kind: 'select',
                required: true,
                options: ACTION_ORDER.map((value) => ({ value, label: ACTION_LABELS[value] })),
              },
              {
                name: 'validUntil',
                label: 'Berlaku sampai',
                kind: 'date',
                description: 'Kosong: sampai dicabut.',
              },
            ]}
            submitLabel="Berikan"
            invalidate={[userKeys.all]}
            onSubmit={(values) => {
              const until = values.maybe('validUntil');
              return createGrant(user.id, {
                module: values.text('module') as GrantModule,
                action: values.text('action') as GrantAction,
                ...(until ? { validUntil: zonedIso(`${until}T23:59`) } : {}),
              });
            }}
          />
        ) : undefined
      }
    >
      <QueryState query={grants}>
        {(items) => (
          <ListTable
            label="Hak tambahan"
            rows={items.filter((item) => !item.revokedAt)}
            rowKey={(row) => row.id}
            empty="Tidak ada hak tambahan."
            columns={[
              { header: 'Modul', cell: (row) => moduleLabel(row.module) },
              { header: 'Aksi', cell: (row) => ACTION_LABELS[row.action as Action] },
              { header: 'Sampai', cell: (row) => formatDateTime(row.validUntil) },
              {
                header: 'Cabut',
                cell: (row) => (
                  <FormDialog
                    trigger={
                      <ActionButton
                        aria-label={`Cabut ${moduleLabel(row.module)} ${ACTION_LABELS[row.action as Action]}`}
                      >
                        Cabut
                      </ActionButton>
                    }
                    title="Cabut hak ini?"
                    submitLabel="Cabut"
                    destructive
                    invalidate={[userKeys.all]}
                    onSubmit={() => revokeGrant(user.id, row.id)}
                  />
                ),
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}
