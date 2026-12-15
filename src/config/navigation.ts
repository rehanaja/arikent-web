import type { Route } from 'next';
import {
  ActivityIcon,
  ArrowLeftRightIcon,
  BriefcaseIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  ChartColumnIcon,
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

import type { ModuleKey } from '@/lib/auth/permissions';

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

/** Nama menu untuk kunci modul; kuncinya sendiri bila modul tidak punya menu. */
export function moduleLabel(module: string): string {
  const item = NAVIGATION.flatMap((group) => group.items).find((entry) => entry.module === module);
  return item?.label ?? module;
}

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Menu (beserta kelompoknya) yang memuat `pathname`. */
export function findNavEntry(pathname: string): { group: NavGroup; item: NavItem } | null {
  for (const group of NAVIGATION) {
    const item = group.items.find((entry) => entry.href && isActivePath(pathname, entry.href));
    if (item) return { group, item };
  }
  return null;
}
