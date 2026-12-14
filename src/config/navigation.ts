import type { Route } from 'next';
import {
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

export interface NavItem {
  label: string;
  icon: LucideIcon;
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
 * adalah struktur Owner (lengkap); penyaringan menurut hak akses menyusul (W-09).
 */
export const NAVIGATION: NavGroup[] = [
  { label: null, items: [{ label: 'Beranda', icon: HouseIcon, href: '/dashboard' }] },
  {
    label: 'Komersial',
    items: [
      { label: 'Clients', icon: ContactIcon },
      { label: 'Vendors', icon: BriefcaseIcon },
      { label: 'Inquiry', icon: InboxIcon },
      { label: 'Booking', icon: CalendarCheckIcon },
      { label: 'Packages', icon: PackageIcon },
      { label: 'Marketing', icon: MegaphoneIcon },
    ],
  },
  {
    label: 'Resource',
    items: [
      { label: 'Scheduling', icon: CalendarDaysIcon },
      { label: 'Talent & Crew', icon: MicIcon },
      { label: 'Sound System & Assets', icon: SpeakerIcon },
      { label: 'Operators', icon: HeadphonesIcon },
      { label: 'Vendor Usage', icon: TruckIcon },
    ],
  },
  { label: 'Operasional', items: [{ label: 'Event Operations', icon: ClipboardListIcon }] },
  {
    label: 'Finance',
    items: [
      { label: 'Invoice', icon: FileTextIcon },
      { label: 'Payment Tracking', icon: WalletIcon },
      { label: 'Income & Expenses', icon: ArrowLeftRightIcon },
      { label: 'Honor & Event Cost Recap', icon: ReceiptIcon },
      { label: 'Financial Reports', icon: ChartColumnIcon },
    ],
  },
  {
    label: 'Administrasi',
    items: [
      { label: 'User Management', icon: UsersIcon },
      { label: 'Role & Permission', icon: ShieldCheckIcon },
      { label: 'Settings', icon: SettingsIcon },
      { label: 'Audit Log', icon: HistoryIcon },
    ],
  },
];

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
