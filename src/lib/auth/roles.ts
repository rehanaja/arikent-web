/**
 * Role bawaan dan nama tampilannya. Key sama dengan `roles.key` di arikent-api; nama role
 * menggambarkan fungsi pekerjaan, bukan nama orang. Keputusan hak tetap dari `permissions`
 * milik sesi, bukan dari key ini.
 */
export const ROLE_KEYS = [
  'owner',
  'admin_client_vendor',
  'admin_talent_sound',
  'admin_marketing',
  'operator',
] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const ROLE_LABELS: Record<RoleKey, string> = {
  owner: 'Owner',
  admin_client_vendor: 'Admin Client & Vendor',
  admin_talent_sound: 'Admin Talent & Sound',
  admin_marketing: 'Admin Marketing',
  operator: 'Operator',
};

/** Nama tampilan role; key yang tidak dikenal ditampilkan apa adanya. */
export function roleLabel(key: string): string {
  return (ROLE_LABELS as Record<string, string>)[key] ?? key;
}
