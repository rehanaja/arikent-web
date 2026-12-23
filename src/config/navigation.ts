import type { Route } from 'next';
import {
  ActivityIcon,
  ArrowLeftRightIcon,
  BriefcaseIcon,
  CalendarCheckIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  ChartColumnIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ContactIcon,
  FileTextIcon,
  HeadphonesIcon,
  HistoryIcon,
  HouseIcon,
  InboxIcon,
  type LucideIcon,
  MegaphoneIcon,
  MicIcon,
  PackageIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SpeakerIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react';

import type { DataScope, ModuleKey } from '@/lib/auth/permissions';

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Modul hak akses; item disembunyikan tanpa hak View. */
  module: ModuleKey;
  /** Tanpa `href` berarti halamannya belum ada: ditampilkan nonaktif, tidak bisa diklik. */
  href?: Route;
}

export interface NavGroup {
  /** `null` untuk kelompok tanpa judul (Beranda). */
  label: string | null;
  items: NavItem[];
}

/**
 * Urutan, nama, dan ikon mengikuti Figma "05 — Navigation Structure". Yang ditampilkan
 * adalah struktur lengkap (Owner); sidebar menyaringnya menurut hak akses.
 */
export const NAVIGATION: NavGroup[] = [
  {
    label: null,
    items: [{ label: 'Beranda', module: 'dashboard', icon: HouseIcon, href: '/dashboard' }],
  },
  {
    label: 'Komersial',
    items: [
      { label: 'Clients', module: 'crm_clients', icon: ContactIcon, href: '/clients' },
      { label: 'Vendors', module: 'crm_vendors', icon: BriefcaseIcon, href: '/vendors' },
      { label: 'Inquiry', module: 'inquiry', icon: InboxIcon, href: '/inquiries' },
      { label: 'Booking', module: 'booking', icon: CalendarCheckIcon, href: '/bookings' },
      { label: 'Packages', module: 'packages', icon: PackageIcon, href: '/packages' },
      { label: 'Marketing', module: 'marketing', icon: MegaphoneIcon, href: '/marketing' },
    ],
  },
  {
    label: 'Resource',
    items: [
      { label: 'Scheduling', module: 'scheduling', icon: CalendarDaysIcon, href: '/scheduling' },
      { label: 'Talent & Crew', module: 'talent_crew', icon: MicIcon, href: '/talent-crew' },
      {
        label: 'Sound System & Assets',
        module: 'sound_assets',
        icon: SpeakerIcon,
        href: '/assets',
      },
      { label: 'Operators', module: 'operators', icon: HeadphonesIcon, href: '/operators' },
      { label: 'Vendor Usage', module: 'vendor_usage', icon: TruckIcon, href: '/vendor-usages' },
    ],
  },
  {
    label: 'Operasional',
    items: [
      {
        label: 'Event Operations',
        module: 'event_operations',
        icon: ClipboardListIcon,
        href: '/events',
      },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Invoice', module: 'invoice', icon: FileTextIcon, href: '/invoices' },
      {
        label: 'Payment Tracking',
        module: 'payment_tracking',
        icon: WalletIcon,
        href: '/payments',
      },
      {
        label: 'Income & Expenses',
        module: 'income_expenses',
        icon: ArrowLeftRightIcon,
        href: '/transactions',
      },
      {
        label: 'Honor & Event Cost Recap',
        module: 'honor_event_cost',
        icon: ReceiptIcon,
        href: '/honor-recap',
      },
      {
        label: 'Financial Reports',
        module: 'financial_reports',
        icon: ChartColumnIcon,
        href: '/reports',
      },
    ],
  },
  {
    label: 'Administrasi',
    items: [
      { label: 'User Management', module: 'user_management', icon: UsersIcon, href: '/users' },
      {
        label: 'Role & Permission',
        module: 'role_permission',
        icon: ShieldCheckIcon,
        href: '/roles',
      },
      { label: 'Settings', module: 'settings', icon: SettingsIcon, href: '/settings' },
      { label: 'Audit Log', module: 'audit_log', icon: HistoryIcon, href: '/audit-log' },
      // Tidak ada di Figma. Data health publik; menu hanya tampil bagi yang melihat Settings.
      { label: 'Status Sistem', module: 'settings', icon: ActivityIcon, href: '/sistem/status' },
    ],
  },
];

/**
 * Menu khusus role Operator (Figma Desktop 108:8927 & 112:6478):
 * tanpa grup Resource/Scheduling, hanya Beranda serta Operasional (Jadwal Saya & Event Saya).
 */
export const OPERATOR_NAVIGATION: NavGroup[] = [
  {
    label: null,
    items: [{ label: 'Beranda', module: 'dashboard', icon: HouseIcon, href: '/dashboard' }],
  },
  {
    label: 'Operasional',
    items: [
      {
        label: 'Jadwal Saya',
        module: 'scheduling',
        icon: CalendarClockIcon,
        href: '/scheduling',
      },
      {
        label: 'Event Saya',
        module: 'event_operations',
        icon: ClipboardCheckIcon,
        href: '/events',
      },
    ],
  },
];

/** Susunan navigasi sesuai role/scope; Operator & role `own_assignments` memakai Jadwal Saya & Event Saya. */
export function navigationForRole(role?: string, dataScope?: DataScope): NavGroup[] {
  if (role !== 'operator' && dataScope !== 'own_assignments') return NAVIGATION;
  const operatorModules = new Set(['dashboard', 'scheduling', 'event_operations']);
  const extras = NAVIGATION.map((group) => ({
    ...group,
    items: group.items.filter((item) => !operatorModules.has(item.module)),
  })).filter((group) => group.items.length > 0);
  return [...OPERATOR_NAVIGATION, ...extras];
}

const EXTRA_MODULE_LABELS: Partial<Record<ModuleKey, string>> = {
  notifications: 'Notifikasi',
  my_account: 'Akun Saya',
};

/** Nama menu untuk kunci modul; menyesuaikan role/scope (mis. Operator: Jadwal Saya & Event Saya). */
export function moduleLabel(
  module: string,
  context?: { role?: string; dataScope?: DataScope },
): string {
  const groups = context ? navigationForRole(context.role, context.dataScope) : NAVIGATION;
  const item = groups.flatMap((group) => group.items).find((entry) => entry.module === module);
  if (item) return item.label;
  return EXTRA_MODULE_LABELS[module as ModuleKey] ?? module;
}

/** Penjelasan cakupan modul untuk role ber-scope khusus (mis. Operator). */
export function moduleScopeHint(module: ModuleKey, dataScope?: DataScope): string | null {
  if (dataScope !== 'own_assignments') return null;
  if (module === 'scheduling') {
    return 'Modul Scheduling · hanya jadwal yang ditugaskan ke akun ini (bukan kalender resource keseluruhan)';
  }
  if (module === 'event_operations') {
    return 'Modul Event Operations · hanya event yang ditugaskan (progres tugas, checklist, catatan, kendala)';
  }
  return null;
}

/** Daftar label menu sidebar yang tampil untuk kombinasi hak akses, role, dan cakupan data. */
export function sidebarMenuLabelsForPermissions(
  permissions: ReadonlySet<string>,
  role?: string,
  dataScope?: DataScope,
): string[] {
  return navigationForRole(role, dataScope)
    .flatMap((group) => group.items)
    .filter((item) => permissions.has(`${item.module}:V`))
    .map((item) => item.label);
}

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu (beserta kelompoknya) yang memuat `pathname`. */
export function findNavEntry(
  pathname: string,
  role?: string,
  dataScope?: DataScope,
): { group: NavGroup; item: NavItem } | null {
  for (const group of navigationForRole(role, dataScope)) {
    const item = group.items.find((entry) => entry.href && isActivePath(pathname, entry.href));
    if (item) return { group, item };
  }
  return null;
}

export interface MobileTabSpec {
  label: string;
  module: ModuleKey;
  href: Route;
  icon: LucideIcon;
}

const MOBILE_ROLE_TABS: Record<string, MobileTabSpec[]> = {
  owner: [
    { label: 'Beranda', module: 'dashboard', href: '/dashboard', icon: HouseIcon },
    { label: 'Booking', module: 'booking', href: '/bookings', icon: CalendarCheckIcon },
    { label: 'Scheduling', module: 'scheduling', href: '/scheduling', icon: CalendarDaysIcon },
    { label: 'Payment', module: 'payment_tracking', href: '/payments', icon: WalletIcon },
  ],
  admin_client_vendor: [
    { label: 'Beranda', module: 'dashboard', href: '/dashboard', icon: HouseIcon },
    { label: 'Inquiry', module: 'inquiry', href: '/inquiries', icon: InboxIcon },
    { label: 'Booking', module: 'booking', href: '/bookings', icon: CalendarCheckIcon },
    { label: 'Invoice', module: 'invoice', href: '/invoices', icon: FileTextIcon },
  ],
  admin_talent_sound: [
    { label: 'Beranda', module: 'dashboard', href: '/dashboard', icon: HouseIcon },
    { label: 'Scheduling', module: 'scheduling', href: '/scheduling', icon: CalendarDaysIcon },
    { label: 'Event', module: 'event_operations', href: '/events', icon: ClipboardListIcon },
    { label: 'Booking', module: 'booking', href: '/bookings', icon: CalendarCheckIcon },
  ],
  admin_marketing: [
    { label: 'Beranda', module: 'dashboard', href: '/dashboard', icon: HouseIcon },
    { label: 'Packages', module: 'packages', href: '/packages', icon: PackageIcon },
    { label: 'Marketing', module: 'marketing', href: '/marketing', icon: MegaphoneIcon },
  ],
  operator: [
    { label: 'Beranda', module: 'dashboard', href: '/dashboard', icon: HouseIcon },
    { label: 'Jadwal Saya', module: 'scheduling', href: '/scheduling', icon: CalendarClockIcon },
    { label: 'Event Saya', module: 'event_operations', href: '/events', icon: ClipboardCheckIcon },
  ],
};

/** Tab utama bottom navigation mobile per role/scope (Figma "Mobile/Bottom nav"). */
export function mobileTabsForRole(role: string, dataScope?: DataScope): MobileTabSpec[] {
  if (dataScope === 'own_assignments') return MOBILE_ROLE_TABS.operator ?? [];
  return MOBILE_ROLE_TABS[role] ?? MOBILE_ROLE_TABS.owner ?? [];
}

const EXTRA_ROUTES: { prefix: Route; label: string }[] = [
  { prefix: '/notifications', label: 'Notifikasi' },
  { prefix: '/akun', label: 'Akun Saya' },
  { prefix: '/down-payments', label: 'Verifikasi DP' },
  { prefix: '/issues', label: 'Kendala Operasional' },
];

/** Judul app bar dan informasi rute induk untuk tombol kembali di mobile detail. */
export function findRouteMeta(
  pathname: string,
  role?: string,
  dataScope?: DataScope,
): {
  title: string;
  parentHref: Route | null;
} {
  const nav = findNavEntry(pathname, role, dataScope);
  if (nav?.item.href) {
    const isDetail = pathname !== nav.item.href && pathname.startsWith(`${nav.item.href}/`);
    return {
      title: nav.item.label,
      parentHref: isDetail ? nav.item.href : null,
    };
  }
  const extra = EXTRA_ROUTES.find((entry) => isActivePath(pathname, entry.prefix));
  if (extra) {
    const isDetail = pathname !== extra.prefix && pathname.startsWith(`${extra.prefix}/`);
    return {
      title: extra.label,
      parentHref: isDetail ? extra.prefix : null,
    };
  }
  return { title: 'Arikent ERP', parentHref: null };
}
