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

/**
 * Kapabilitas bisnis di luar CRUD (salinan manual dari
 * `arikent-api/src/modules/access/permission-matrix.ts`). Membutuhkan View (`:V`) pada modulnya.
 */
export const CAPABILITIES = [
  'booking:convert',
  'booking:view_price',
  'packages:view_price',
  'packages:view_internal',
  'packages:view_non_public',
  'packages:edit_info',
  'packages:draft_manage',
  'packages:submit_approval',
  'packages:manage_pricing',
  'packages:approve_change',
  'inquiry:be_handler',
  'event_operations:correct_status',
  'scheduling:override_conflict',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

/** Cakupan data role: seluruh organisasi atau hanya acara/tugas milik akun ini. */
export const DATA_SCOPES = ['all', 'own_assignments'] as const;
export type DataScope = (typeof DATA_SCOPES)[number];

/** Modul khusus Owner: tidak bisa diberikan lewat grant atau hak role (sama dengan API). */
export const ADMIN_MODULES: ReadonlySet<ModuleKey> = new Set<ModuleKey>([
  'user_management',
  'role_permission',
  'settings',
  'audit_log',
]);

/**
 * Tindakan yang benar-benar didukung oleh tiap modul (selaras dengan endpoint API dan matriks
 * hak UX 04). Dipakai agar tampilan Role & Permission dan form edit/grant tidak menampilkan
 * tindakan fiktif seperti Create/Delete pada Beranda atau Audit Log.
 */
export const MODULE_SUPPORTED_ACTIONS: Record<ModuleKey, readonly Action[]> = {
  dashboard: ['V'],
  crm_clients: ['V', 'C', 'E', 'D'],
  crm_vendors: ['V', 'C', 'E', 'D'],
  inquiry: ['V', 'C', 'E', 'D'],
  booking: ['V', 'C', 'E', 'D'],
  packages: ['V', 'C', 'E', 'D', 'A'],
  marketing: ['V', 'C', 'E', 'D'],
  scheduling: ['V', 'C', 'E', 'D', 'A'],
  talent_crew: ['V', 'C', 'E', 'D'],
  sound_assets: ['V', 'C', 'E', 'D'],
  operators: ['V', 'C', 'E', 'D'],
  vendor_usage: ['V', 'C', 'E', 'A'],
  event_operations: ['V', 'C', 'E'],
  invoice: ['V', 'C', 'E', 'D', 'X'],
  payment_tracking: ['V', 'C', 'E', 'D', 'A'],
  income_expenses: ['V', 'C', 'E', 'D', 'A'],
  honor_event_cost: ['V', 'C', 'E', 'D', 'A'],
  financial_reports: ['V', 'X'],
  user_management: ['V', 'C', 'E', 'D'],
  role_permission: ['V', 'E'],
  settings: ['V', 'E'],
  audit_log: ['V', 'X'],
  notifications: ['V', 'E'],
  my_account: ['V', 'E'],
};

/** Tindakan efektif yang ditampilkan untuk satu modul (Owner memakai tindakan yang didukung modul). */
export function effectiveModuleActions(
  module: ModuleKey,
  actions: readonly Action[],
  isSuperAdmin = false,
): Action[] {
  if (isSuperAdmin) return [...MODULE_SUPPORTED_ACTIONS[module]];
  return [...actions];
}

/**
 * Kapabilitas bisnis yang benar-benar aktif: sama dengan `PermissionService.list` di API,
 * kapabilitas hanya berlaku bila role memiliki Read (`:V`) pada modul induknya (atau Super Admin).
 */
export function activeCapabilities(
  permissions: readonly string[],
  capabilities: readonly string[],
  isSuperAdmin = false,
): Capability[] {
  const known = new Set<string>(CAPABILITIES);
  if (isSuperAdmin) return [...CAPABILITIES];
  const permSet = new Set(permissions);
  return capabilities.filter((cap): cap is Capability => {
    if (!known.has(cap)) return false;
    const [module] = cap.split(':') as [ModuleKey, string];
    return permSet.has(`${module}:V`);
  });
}

/** Sama dengan guard API: tindakan apa pun juga mensyaratkan Read (V) pada modulnya. */
export function can(permissions: ReadonlySet<string>, module: ModuleKey, action: Action): boolean {
  return permissions.has(`${module}:V`) && permissions.has(`${module}:${action}`);
}

/** Kapabilitas juga mensyaratkan Read (V) pada modulnya, sama dengan `PermissionService.list`. */
export function hasCapability(permissions: ReadonlySet<string>, capability: Capability): boolean {
  const [module] = capability.split(':') as [ModuleKey, string];
  return permissions.has(`${module}:V`) && permissions.has(capability);
}
