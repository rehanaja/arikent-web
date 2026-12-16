/**
 * Modul dan tindakan pada `role_permissions` arikent-api. Salinan manual dari
 * `arikent-api/src/modules/access/permission-matrix.ts` (kontrak OpenAPI hanya
 * menyebutnya string); perbarui bersamaan bila backend menambah modul.
 */
export const MODULE_KEYS = [
  'dashboard',
  'crm_clients',
  'crm_vendors',
  'inquiry',
  'booking',
  'packages',
  'marketing',
  'scheduling',
  'talent_crew',
  'sound_assets',
  'operators',
  'vendor_usage',
  'event_operations',
  'invoice',
  'payment_tracking',
  'income_expenses',
  'honor_event_cost',
  'financial_reports',
  'user_management',
  'role_permission',
  'settings',
  'audit_log',
  'notifications',
  'my_account',
] as const;

/**
 * Kode tindakan API: V read, C create, E update, D delete, A approve, X export. Tampilan memakai
 * huruf CRUD, lihat `labels.ts`.
 */
export const ACTIONS = ['V', 'C', 'E', 'D', 'A', 'X'] as const;

export type ModuleKey = (typeof MODULE_KEYS)[number];
export type Action = (typeof ACTIONS)[number];
/** Bentuk yang dikirim `GET /auth/me`, mis. `booking:V`. */
export type Permission = `${ModuleKey}:${Action}`;

/** Modul khusus Owner: tidak bisa diberikan lewat grant atau hak role (sama dengan API). */
export const ADMIN_MODULES: ReadonlySet<ModuleKey> = new Set<ModuleKey>([
  'user_management',
  'role_permission',
  'settings',
  'audit_log',
]);

/** Sama dengan guard API: tindakan apa pun juga mensyaratkan Read (V) pada modulnya. */
export function can(permissions: ReadonlySet<string>, module: ModuleKey, action: Action): boolean {
  return permissions.has(`${module}:V`) && permissions.has(`${module}:${action}`);
}
