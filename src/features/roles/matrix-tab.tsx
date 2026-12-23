'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { moduleLabel, moduleScopeHint, sidebarMenuLabelsForPermissions } from '@/config/navigation';
import { useCan } from '@/lib/auth';
import {
  ACTION_CODES,
  ACTION_LABELS,
  ACTION_ORDER,
  actionCodes,
  CAPABILITY_LABELS,
  DATA_SCOPE_LABELS,
} from '@/lib/auth/labels';
import {
  activeCapabilities,
  effectiveModuleActions,
  MODULE_KEYS,
  MODULE_SUPPORTED_ACTIONS,
  type ModuleKey,
} from '@/lib/auth/permissions';

import { type Role, roleActions, roleKeys, roleListQuery, updateRolePermissions } from './api';
import { type Draft, EDITABLE_MODULES, toggle, toPermissions } from './matrix';
import { TabBar } from './tab-bar';

const draftOf = (role: Role): Draft =>
  new Map(EDITABLE_MODULES.map((module) => [module, new Set(roleActions(role, module))]));

function Legend() {
  return (
    <ul aria-label="Arti huruf hak" className="flex flex-wrap gap-2 text-xs">
      {ACTION_ORDER.map((action) => (
        <li key={action} className="rounded-full bg-muted px-3 py-1 text-muted-foreground">
          <span className="font-semibold text-foreground">{ACTION_CODES[action]}</span>{' '}
          {ACTION_LABELS[action]}
        </li>
      ))}
    </ul>
  );
}

function MenuPreview({
  permissions,
  roleKey,
  dataScope,
}: {
  permissions: ReadonlySet<string>;
  roleKey: string;
  dataScope: Role['dataScope'];
}) {
  const sidebarMenus = sidebarMenuLabelsForPermissions(permissions, roleKey, dataScope);
  const topbarMenus = [
    permissions.has('notifications:V') ? 'Notifikasi' : null,
    permissions.has('my_account:V') ? 'Akun Saya' : null,
  ].filter((item): item is string => item !== null);

  return (
    <div className="flex flex-col gap-2 text-xs">
      <div>
        <p className="font-medium text-foreground">Menu sidebar yang tampil</p>
        <p className="mt-1 text-muted-foreground">
          {sidebarMenus.length === 0 ? 'Tidak ada menu sidebar.' : sidebarMenus.join(' · ')}
        </p>
      </div>
      {topbarMenus.length > 0 ? (
        <div>
          <p className="font-medium text-foreground">Bilah atas &amp; akun</p>
          <p className="mt-0.5 text-muted-foreground">{topbarMenus.join(' · ')}</p>
        </div>
      ) : null}
    </div>
  );
}

/** Daftar modul, cakupan data, menu aktif, dan kapabilitas satu role (mode baca). */
function RoleView({ role }: { role: Role }) {
  const roleCtx = { role: role.key, dataScope: role.dataScope };
  const permSet = new Set(role.permissions);
  const scopeMeta = DATA_SCOPE_LABELS[role.dataScope];
  const capabilities = activeCapabilities(role.permissions, role.capabilities, role.isSuperAdmin);
  const available = MODULE_KEYS.filter((module) => roleActions(role, module).length > 0);
  const unavailable = MODULE_KEYS.filter((module) => roleActions(role, module).length === 0);

  return (
    <>
      <Section title={`Ringkasan peran · ${role.name}`}>
        <div className="flex flex-col gap-3">
          {role.description ? (
            <p className="text-sm text-secondary-foreground">{role.description}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={role.dataScope === 'own_assignments' ? 'info' : 'neutral'}
              label={`Cakupan: ${scopeMeta.label}`}
            />
            {role.canBeFieldOperator ? (
              <StatusBadge tone="neutral" label="Operator lapangan" />
            ) : null}
            {role.isSuperAdmin ? <StatusBadge tone="success" label="Super Admin" /> : null}
          </div>
          <p className="text-xs text-muted-foreground">{scopeMeta.description}</p>
          <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
            <MenuPreview permissions={permSet} roleKey={role.key} dataScope={role.dataScope} />
          </div>
        </div>
      </Section>

      <Section title={`${role.name} · modul tersedia`}>
        <ul className="flex flex-col divide-y divide-border">
          {available.map((module) => {
            const actions = effectiveModuleActions(
              module,
              roleActions(role, module),
              role.isSuperAdmin,
            );
            const hint = moduleScopeHint(module, role.dataScope);
            return (
              <li
                key={module}
                className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <span className="text-sm font-medium">{moduleLabel(module, roleCtx)}</span>
                  {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
                </div>
                <span
                  className="shrink-0 font-mono text-xs tracking-widest text-muted-foreground"
                  aria-label={ACTION_ORDER.filter((action) => actions.includes(action))
                    .map((action) => ACTION_LABELS[action])
                    .join(', ')}
                >
                  {actionCodes(actions)}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      {capabilities.length > 0 ? (
        <Section
          title="Kapabilitas khusus aktif"
          description="Aturan bisnis di luar CRUD (harga, konversi booking, override jadwal). Dikelola lewat definisi role, bukan grant."
        >
          <ul className="flex flex-col divide-y divide-border">
            {capabilities.map((cap) => {
              const [capModule] = cap.split(':') as [ModuleKey, string];
              return (
                <li
                  key={cap}
                  className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="text-sm">{CAPABILITY_LABELS[cap]}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {moduleLabel(capModule, roleCtx)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      <Section title="Tidak tersedia">
        <p className="text-sm text-muted-foreground">
          {unavailable.length === 0
            ? 'Semua modul tersedia.'
            : unavailable.map((module) => moduleLabel(module, roleCtx)).join(' · ')}
        </p>
      </Section>
    </>
  );
}

/** Tabel centang modul x tindakan untuk satu role. */
function RoleEditor({ role, onDone }: { role: Role; onDone: () => void }) {
  const queryClient = useQueryClient();
  const roleCtx = { role: role.key, dataScope: role.dataScope };
  const [draft, setDraft] = useState<Draft>(() => draftOf(role));
  const save = useMutation({
    mutationFn: () => updateRolePermissions(role.key, toPermissions(draft)),
    onSuccess: async () => {
      toast.success(`Hak ${role.name} disimpan`);
      await queryClient.invalidateQueries({ queryKey: roleKeys.all });
      onDone();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const draftPermSet = new Set(
    toPermissions(draft).map(({ module, action }) => `${module}:${action}`),
  );

  return (
    <Section title={`Ubah hak ${role.name}`}>
      <div className="rounded-lg border border-border/70 bg-muted/35 p-3">
        <MenuPreview permissions={draftPermSet} roleKey={role.key} dataScope={role.dataScope} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Hak {role.name} per modul</caption>
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="py-2 pr-4 font-medium">
                Modul
              </th>
              {ACTION_ORDER.map((action) => (
                <th
                  key={action}
                  scope="col"
                  title={ACTION_LABELS[action]}
                  className="w-12 py-2 text-center font-mono font-medium"
                >
                  {ACTION_CODES[action]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {EDITABLE_MODULES.map((module: ModuleKey) => {
              const label = moduleLabel(module, roleCtx);
              const hint = moduleScopeHint(module, role.dataScope);
              const supported = MODULE_SUPPORTED_ACTIONS[module];
              return (
                <tr key={module}>
                  <th scope="row" className="py-2 pr-4 text-left font-normal">
                    <span className="block">{label}</span>
                    {hint ? (
                      <span className="block text-xs text-muted-foreground">{hint}</span>
                    ) : null}
                  </th>
                  {ACTION_ORDER.map((action) => {
                    const checked = draft.get(module)?.has(action) ?? false;
                    const available = supported.includes(action) || checked;
                    return (
                      <td key={action} className="text-center">
                        <span className="inline-flex size-11 items-center justify-center">
                          {available ? (
                            <Checkbox
                              aria-label={`${label} ${ACTION_LABELS[action]}`}
                              checked={checked}
                              disabled={save.isPending}
                              onCheckedChange={(value) => {
                                setDraft((current) =>
                                  toggle(current, module, action, value === true),
                                );
                              }}
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground/40" aria-hidden="true">
                              —
                            </span>
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Mencentang tindakan lain otomatis mencentang Read; mencabut Read mencabut semua tindakan
        modul itu. Tanda “—” menandakan tindakan tidak berlaku pada modul tersebut. User Management,
        Role &amp; Permission, Settings, dan Audit Log khusus Owner.
      </p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={save.isPending}>
          Batal
        </Button>
        <Button
          type="button"
          onClick={() => {
            save.mutate();
          }}
          disabled={save.isPending}
        >
          Simpan hak
        </Button>
      </div>
    </Section>
  );
}

/** Hak tiap role dari API; Owner dapat mengubah hak role selain Owner. */
export function MatrixTab() {
  const roles = useQuery(roleListQuery());
  const canEdit = useCan('role_permission', 'E');
  const [selected, setSelected] = useState('owner');
  const [editing, setEditing] = useState(false);

  return (
    <QueryState query={roles}>
      {(data) => {
        const role = data.find((item) => item.key === selected) ?? data[0];
        if (!role) return <p className="text-sm text-muted-foreground">Belum ada role.</p>;
        const editable = canEdit && !role.isSuperAdmin;
        return (
          <div className="flex flex-col gap-4">
            <TabBar
              label="Role"
              tabs={data.map((item) => ({ key: item.key, label: item.name }))}
              value={role.key}
              onChange={(key) => {
                setSelected(key);
                setEditing(false);
              }}
              idPrefix="role"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Legend />
              {editable && !editing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditing(true);
                  }}
                >
                  Ubah hak {role.name}
                </Button>
              ) : null}
            </div>
            <div
              id="role-panel"
              role="tabpanel"
              aria-labelledby={`role-tab-${role.key}`}
              className="contents"
            >
              {editing && editable ? (
                <RoleEditor
                  key={role.key}
                  role={role}
                  onDone={() => {
                    setEditing(false);
                  }}
                />
              ) : (
                <RoleView role={role} />
              )}
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-info p-3 text-sm text-info-foreground">
              <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {role.isSuperAdmin
                ? 'Owner selalu memiliki semua hak dan tidak bisa diubah.'
                : 'Perubahan hak role berlaku untuk semua akun ber-role ini pada permintaan berikutnya dan tercatat di audit log. Untuk satu orang saja, pakai grant tambahan.'}
            </p>
          </div>
        );
      }}
    </QueryState>
  );
}
