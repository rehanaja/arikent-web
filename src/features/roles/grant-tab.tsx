'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';

import { zonedIso } from '@/components/common/form/fields';
import { ChoiceRow } from '@/components/common/choice-row';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { moduleLabel } from '@/config/navigation';
import { useCan } from '@/lib/auth';
import { ACTION_LABELS } from '@/lib/auth/labels';
import { ACTIONS, type Action, MODULE_KEYS, type ModuleKey } from '@/lib/auth/permissions';
import { roleLabel } from '@/lib/auth/roles';

import { createGrant, type GrantModule, userKeys, userListQuery } from '../users/api';
import { Grants } from '../users/grants';
import { type RoleKey, roleActions } from './matrix';

/** Modul administrasi tidak bisa didelegasikan (sama dengan API). */
const NOT_DELEGABLE = new Set<ModuleKey>([
  'user_management',
  'role_permission',
  'settings',
  'audit_log',
]);
const MODULES = MODULE_KEYS.filter((key) => !NOT_DELEGABLE.has(key));
const FIELD = 'h-11 w-full rounded-md border border-input bg-card px-3 text-sm';

function joinActions(actions: readonly Action[]): string {
  return actions.length === 0 ? 'tidak ada akses' : actions.join(' ');
}

export function GrantTab() {
  const ids = { user: useId(), module: useId(), until: useId() };
  const queryClient = useQueryClient();
  const canGrant = useCan('role_permission', 'E');
  const users = useQuery(userListQuery({ page: 1, limit: 100 }));
  const [userId, setUserId] = useState('');
  const [module, setModule] = useState<ModuleKey>('packages');
  const [chosen, setChosen] = useState<ReadonlySet<Action>>(new Set());
  const [until, setUntil] = useState('');

  const save = useMutation({
    mutationFn: async () => {
      for (const action of chosen) {
        await createGrant(userId, {
          module: module as GrantModule,
          action,
          ...(until ? { validUntil: zonedIso(`${until}T23:59`) } : {}),
        });
      }
    },
    onSuccess: async () => {
      toast.success('Grant disimpan');
      setChosen(new Set());
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  if (!canGrant) {
    return (
      <p className="text-sm text-muted-foreground">Anda tidak punya hak mengubah hak tambahan.</p>
    );
  }

  return (
    <QueryState query={users}>
      {(data) => {
        const candidates = data.items.filter((user) => user.role !== 'owner');
        const selected = candidates.find((user) => user.id === userId);
        const base = selected ? roleActions(module, selected.role as RoleKey) : [];
        const after = ACTIONS.filter(
          (action) =>
            base.includes(action) || (chosen.size > 0 && (action === 'V' || chosen.has(action))),
        );
        const blocked = ACTIONS.filter((action) => !after.includes(action));

        return (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Perluasan akses berscope untuk satu pengguna; tercatat di audit log dan berlaku pada
              permintaan berikutnya.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              <Section title="Grant baru">
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    save.mutate();
                  }}
                >
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.user} className="text-sm font-medium">
                      Pengguna
                    </label>
                    <select
                      id={ids.user}
                      value={userId}
                      onChange={(event) => {
                        setUserId(event.target.value);
                      }}
                      className={FIELD}
                    >
                      <option value="">Pilih pengguna</option>
                      {candidates.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.fullName} · {roleLabel(user.role)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.module} className="text-sm font-medium">
                      Modul
                    </label>
                    <select
                      id={ids.module}
                      value={module}
                      onChange={(event) => {
                        setModule(event.target.value as ModuleKey);
                        setChosen(new Set());
                      }}
                      className={FIELD}
                    >
                      {MODULES.map((key) => (
                        <option key={key} value={key}>
                          {moduleLabel(key)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <fieldset className="flex flex-col gap-1">
                    <legend className="text-sm text-muted-foreground">Tindakan</legend>
                    {ACTIONS.map((action) => {
                      const owned = base.includes(action);
                      const forced = action === 'V';
                      const checked = owned || chosen.has(action) || (forced && chosen.size > 0);
                      return (
                        <ChoiceRow key={action}>
                          <Checkbox
                            checked={checked}
                            disabled={owned || forced}
                            onCheckedChange={(value) => {
                              const next = new Set(chosen);
                              if (value === true) next.add(action);
                              else next.delete(action);
                              setChosen(next);
                            }}
                          />
                          <span>{ACTION_LABELS[action]}</span>
                        </ChoiceRow>
                      );
                    })}
                    <p className="text-xs text-muted-foreground">
                      View sudah dimiliki dari hak awal dan menjadi prasyarat tindakan lain.
                    </p>
                  </fieldset>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={ids.until} className="text-sm font-medium">
                      Berlaku sampai
                    </label>
                    <input
                      id={ids.until}
                      type="date"
                      value={until}
                      onChange={(event) => {
                        setUntil(event.target.value);
                      }}
                      className={FIELD}
                    />
                    <p className="text-xs text-muted-foreground">Kosong: sampai dicabut.</p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setChosen(new Set());
                        setUntil('');
                      }}
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        !selected ||
                        [...chosen].filter((a) => a !== 'V' && !base.includes(a)).length === 0 ||
                        save.isPending
                      }
                    >
                      Simpan grant
                    </Button>
                  </div>
                </form>
              </Section>
              <Section title="Pratinjau cakupan akses">
                {selected ? (
                  <dl className="flex flex-col gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">Sebelum</dt>
                      <dd>
                        {moduleLabel(module)}: {joinActions(base)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Sesudah</dt>
                      <dd>
                        {moduleLabel(module)}: {joinActions(after)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Tetap tidak tersedia</dt>
                      <dd>
                        {blocked.length === 0
                          ? 'Tidak ada'
                          : blocked.map((action) => ACTION_LABELS[action]).join(', ')}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Pilih pengguna untuk melihat pratinjau.
                  </p>
                )}
                <p className="flex items-start gap-2 rounded-lg bg-info p-3 text-sm text-info-foreground">
                  <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  Menu tidak bertambah; berlaku pada permintaan berikutnya.
                </p>
              </Section>
            </div>
            {selected ? <Grants user={selected} canAdd={false} /> : null}
          </div>
        );
      }}
    </QueryState>
  );
}
