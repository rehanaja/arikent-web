import {
  ACTIONS,
  type Action,
  ADMIN_MODULES,
  MODULE_KEYS,
  type ModuleKey,
} from '@/lib/auth/permissions';

export { ROLE_KEYS, ROLE_LABELS, type RoleKey } from '@/lib/auth/roles';

/** Modul yang haknya bisa diatur untuk role selain Owner. */
export const EDITABLE_MODULES = MODULE_KEYS.filter((module) => !ADMIN_MODULES.has(module));

export type Draft = ReadonlyMap<ModuleKey, ReadonlySet<Action>>;

/**
 * Centang satu tindakan dengan aturan Read: tindakan lain menambahkan Read, dan mencabut Read
 * mencabut semua tindakan modul itu (sama dengan API).
 */
export function toggle(draft: Draft, module: ModuleKey, action: Action, on: boolean): Draft {
  const next = new Map(draft);
  const actions = new Set(next.get(module) ?? []);
  if (on) {
    actions.add(action);
    actions.add('V');
  } else if (action === 'V') {
    actions.clear();
  } else {
    actions.delete(action);
  }
  next.set(module, actions);
  return next;
}

/** Bentuk body `PUT /roles/{key}/permissions`, berurutan modul lalu tindakan. */
export function toPermissions(draft: Draft): { module: ModuleKey; action: Action }[] {
  return MODULE_KEYS.flatMap((module) =>
    ACTIONS.filter((action) => draft.get(module)?.has(action)).map((action) => ({
      module,
      action,
    })),
  );
}
