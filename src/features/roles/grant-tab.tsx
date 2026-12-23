'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';

import { ChoiceRow } from '@/components/common/choice-row';
import { zonedIso } from '@/components/common/form/fields';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { moduleLabel } from '@/config/navigation';
import { useCan } from '@/lib/auth';
import { ACTION_LABELS, ACTION_ORDER, actionCodes } from '@/lib/auth/labels';
import {
  type Action,
  ADMIN_MODULES,
  MODULE_KEYS,
  MODULE_SUPPORTED_ACTIONS,
  type ModuleKey,
} from '@/lib/auth/permissions';
import { roleLabel } from '@/lib/auth/roles';

import { createGrant, type GrantModule, userKeys, userListQuery } from '../users/api';
import { Grants } from '../users/grants';
import { roleActions, roleListQuery } from './api';

const MODULES = MODULE_KEYS.filter((key) => !ADMIN_MODULES.has(key));
const FIELD = 'h-11 w-full rounded-md border border-input bg-card px-3 text-sm';

function joinActions(actions: readonly Action[]): string {
  return actions.length === 0 ? 'tidak ada akses' : actionCodes(actions);
}

export function GrantTab() {
  const ids = { user: useId(), module: useId(), until: useId() };
  const queryClient = useQueryClient();
  const canGrant = useCan('role_permission', 'E');
  const users = useQuery(userListQuery({ page: 1, limit: 100 }));
  const roles = useQuery(roleListQuery());
  const [userId, setUserId] = useState('');
  const [module, setModule] = useState<ModuleKey>('packages');
  const [chosen, setChosen] = useState<ReadonlySet<Action>>(new Set());
  const [until, setUntil] = useState('');

  const save = useMutation({
    mutationFn: async (actionsToGrant: readonly Action[]) => {
      for (const action of actionsToGrant) {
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
        const role = roles.data?.find((item) => item.key === selected?.role);
        const roleCtx = role ? { role: role.key, dataScope: role.dataScope } : undefined;
        const supportedActions = ACTION_ORDER.filter((action) =>
          MODULE_SUPPORTED_ACTIONS[module].includes(action),
        );
        const base = role ? roleActions(role, module) : [];
        const hasNonReadChosen = [...chosen].some((action) => action !== 'V');
        const actionsToGrant = supportedActions.filter(
          (action) =>
            !base.includes(action) && (chosen.has(action) || (action === 'V' && hasNonReadChosen)),
        );
        const after = supportedActions.filter(
          (action) => base.includes(action) || actionsToGrant.includes(action),
        );
        const blocked = supportedActions.filter((action) => !after.includes(action));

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
                    if (actionsToGrant.length > 0) save.mutate(actionsToGrant);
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
                        setChosen(new Set());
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
                          {moduleLabel(key, roleCtx)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <fieldset className="flex flex-col gap-1">
                    <legend className="text-sm text-muted-foreground">Tindakan</legend>
                    {supportedActions.map((action) => {
                      const owned = base.includes(action);
                      const impliedRead = action === 'V' && hasNonReadChosen;
                      const checked = owned || chosen.has(action) || impliedRead;
                      return (
                        <ChoiceRow key={action}>
                          <Checkbox
                            checked={checked}
                            disabled={owned || impliedRead}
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
                      Read dapat diberikan sendiri, atau otomatis ikut disertakan bila memilih
                      tindakan lain pada modul yang belum dimiliki.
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
                      disabled={!selected || actionsToGrant.length === 0 || save.isPending}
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
                        {moduleLabel(module, roleCtx)}: {joinActions(base)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Sesudah</dt>
                      <dd>
                        {moduleLabel(module, roleCtx)}: {joinActions(after)}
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
                  Berlaku pada permintaan berikutnya; pemberian hak Read pada modul baru juga
                  menampilkan menunya sesuai cakupan role.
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
