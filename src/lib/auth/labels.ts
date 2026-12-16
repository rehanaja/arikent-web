import type { Action } from './permissions';

/**
 * Penamaan tindakan di tampilan: CRUD ditambah Approve dan Export. Kode yang dikirim API
 * tetap V C E D A X (V = Read, E = Update).
 */
export const ACTION_LABELS: Record<Action, string> = {
  C: 'Create',
  V: 'Read',
  E: 'Update',
  D: 'Delete',
  A: 'Approve',
  X: 'Export',
};

/** Huruf singkat tindakan di tampilan. */
export const ACTION_CODES: Record<Action, string> = {
  C: 'C',
  V: 'R',
  E: 'U',
  D: 'D',
  A: 'A',
  X: 'X',
};

/** Urutan tampil: C R U D A X. */
export const ACTION_ORDER = ['C', 'V', 'E', 'D', 'A', 'X'] as const satisfies readonly Action[];

/** Huruf tindakan berurutan C R U D A X, mis. "C R U D". */
export function actionCodes(actions: Iterable<Action>): string {
  const owned = new Set(actions);
  return ACTION_ORDER.filter((action) => owned.has(action))
    .map((action) => ACTION_CODES[action])
    .join(' ');
}
