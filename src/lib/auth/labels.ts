import type { Action, Capability, DataScope } from './permissions';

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

/** Label cakupan data role untuk tampilan Role & Permission. */
export const DATA_SCOPE_LABELS: Record<DataScope, { label: string; description: string }> = {
  all: {
    label: 'Seluruh data organisasi',
    description: 'Melihat data sesuai hak modul pada seluruh event dan transaksi.',
  },
  own_assignments: {
    label: 'Hanya tugas & event sendiri',
    description:
      'Hanya mengakses jadwal dan event yang ditugaskan ke akun ini (menu tampil sebagai Jadwal Saya & Event Saya).',
  },
};

/** Penjelasan Bahasa Indonesia untuk setiap kapabilitas bisnis di luar CRUD. */
export const CAPABILITY_LABELS: Record<Capability, string> = {
  'booking:convert': 'Konversi inquiry ke booking resmi',
  'booking:view_price': 'Lihat harga booking & dampak pembatalan',
  'packages:view_price': 'Lihat harga jual paket & add-on',
  'packages:view_internal': 'Lihat kebijakan DP/pelunasan & riwayat versi paket',
  'packages:view_non_public': 'Lihat paket non-publik, draft & arsip',
  'packages:edit_info': 'Ubah informasi deskriptif & pemasaran paket',
  'packages:draft_manage': 'Susun draft paket & add-on baru',
  'packages:submit_approval': 'Ajukan persetujuan publikasi & perubahan paket ke Owner',
  'packages:manage_pricing': 'Kelola harga, komposisi & publikasi paket langsung',
  'packages:approve_change': 'Setujui, minta revisi, atau tolak pengajuan katalog paket',
  'inquiry:be_handler': 'Dapat ditugaskan sebagai PIC inquiry',
  'event_operations:correct_status': 'Koreksi status event & penugasan',
  'scheduling:override_conflict': 'Override bentrok jadwal non-operator',
};

/** Huruf tindakan berurutan C R U D A X, mis. "C R U D". */
export function actionCodes(actions: Iterable<Action>): string {
  const owned = new Set(actions);
  return ACTION_ORDER.filter((action) => owned.has(action))
    .map((action) => ACTION_CODES[action])
    .join(' ');
}
