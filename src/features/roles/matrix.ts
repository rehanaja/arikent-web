import { ACTIONS, type Action, type ModuleKey } from '@/lib/auth/permissions';

/**
 * Matriks hak awal role, salinan manual dari
 * `arikent-api/src/modules/access/permission-matrix.ts` (API belum punya endpoint untuk
 * membacanya). Bagian dari seed `role_permissions`: mengubahnya di backend berarti
 * migrasi baru, jadi salinan ini diperbarui bersamaan.
 */
export const ROLE_KEYS = ['owner', 'iskandar', 'lusi', 'dhea', 'operator'] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_LABELS: Record<RoleKey, string> = {
  owner: 'Owner',
  iskandar: 'Iskandar',
  lusi: 'Lusi',
  dhea: 'Dhea',
  operator: 'Operator',
};

/** Kolom mengikuti urutan `ROLE_KEYS`; string kosong berarti semua tindakan ditolak. */
export const MATRIX: Record<ModuleKey, readonly [string, string, string, string, string]> = {
  dashboard: ['V', 'V', 'V', 'V', 'V'],
  crm_clients: ['VCEDX', 'VCE', '', '', ''],
  crm_vendors: ['VCEDX', 'VCE', 'V', '', ''],
  inquiry: ['VCEDX', 'VCE', 'V', '', ''],
  booking: ['VCEDX', 'VCE', 'V', '', ''],
  packages: ['VCEDX', 'V', 'V', 'V', ''],
  marketing: ['VCEDX', '', '', 'VCED', ''],
  scheduling: ['VCEDAX', 'V', 'VCED', '', 'V'],
  talent_crew: ['VCEDX', '', 'VCE', '', ''],
  sound_assets: ['VCEDX', 'V', 'VCE', '', ''],
  operators: ['VCEDX', '', 'VE', '', ''],
  vendor_usage: ['VCEDAX', 'VCE', 'VCE', '', ''],
  event_operations: ['VCEDX', 'V', 'VCE', '', 'VCE'],
  invoice: ['VCEDX', 'VCEX', '', '', ''],
  payment_tracking: ['VCEDAX', 'VCE', '', '', ''],
  income_expenses: ['VCEDAX', 'VCE', 'VCE', '', ''],
  honor_event_cost: ['VCEDAX', '', 'VCE', '', ''],
  financial_reports: ['VX', '', '', '', ''],
  user_management: ['VCED', '', '', '', ''],
  role_permission: ['VE', '', '', '', ''],
  settings: ['VE', '', '', '', ''],
  audit_log: ['VX', '', '', '', ''],
  notifications: ['VE', 'VE', 'VE', 'VE', 'VE'],
  my_account: ['VE', 'VE', 'VE', 'VE', 'VE'],
};

/** Tindakan yang diizinkan `role` pada `module`, berurutan menurut `ACTIONS`. */
export function roleActions(module: ModuleKey, role: RoleKey): Action[] {
  const granted = MATRIX[module][ROLE_KEYS.indexOf(role)] ?? '';
  return ACTIONS.filter((action) => granted.includes(action));
}
