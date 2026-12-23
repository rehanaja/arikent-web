'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BriefcaseIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  CompassIcon,
  ContactIcon,
  FileTextIcon,
  InboxIcon,
  Loader2Icon,
  MegaphoneIcon,
  PackageIcon,
  SearchIcon,
  XIcon,
} from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { navigationForRole } from '@/config/navigation';
import { bookingListQuery } from '@/features/bookings/api';
import { clientListQuery } from '@/features/clients/api';
import { eventListQuery } from '@/features/events/api';
import { inquiryListQuery } from '@/features/inquiries/api';
import { invoiceListQuery } from '@/features/invoices/api';
import { campaignListQuery } from '@/features/marketing/api';
import { packageListQuery } from '@/features/packages/api';
import { vendorListQuery } from '@/features/vendors/api';
import { useCan, useCapability, useSession } from '@/lib/auth';
import { formatDate } from '@/lib/format';

export interface SearchPageLink {
  label: string;
  group: string;
  href: Route;
  keywords: string;
}

/** Daftar halaman yang boleh diakses pengguna saat ini untuk pencarian cepat. */
export function allowedQuickLinks(params: {
  role: string;
  dataScope: 'all' | 'own_assignments';
  permissions: ReadonlySet<string>;
  canApprovePackage: boolean;
  canSubmitApproval: boolean;
}): SearchPageLink[] {
  const { role, dataScope, permissions, canApprovePackage, canSubmitApproval } = params;
  const groups = navigationForRole(role, dataScope);
  const items: SearchPageLink[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.href && permissions.has(`${item.module}:V`)) {
        items.push({
          label: item.label,
          group: group.label ?? 'Utama',
          href: item.href,
          keywords: `${item.label} ${group.label ?? ''} ${item.href}`.toLowerCase(),
        });
      }
    }
  }

  if (permissions.has('packages:V')) {
    items.push(
      {
        label: 'Add-on Paket',
        group: 'Packages',
        href: '/packages/addons',
        keywords: 'addon add-on tambahan saxophone durasi packages',
      },
      {
        label: 'Promosi Komersial',
        group: 'Packages',
        href: '/packages/promotions',
        keywords: 'promo promosi diskon potongan packages',
      },
    );
    if (canApprovePackage || canSubmitApproval) {
      items.push({
        label: canApprovePackage ? 'Antrean Approval Paket' : 'Status Pengajuan Paket',
        group: 'Packages',
        href: '/packages/approvals',
        keywords: 'approval persetujuan pengajuan paket packages',
      });
    }
  }
  if (permissions.has('notifications:V')) {
    items.push({
      label: 'Notifikasi',
      group: 'Akun',
      href: '/notifications',
      keywords: 'notifikasi pemberitahuan inbox',
    });
  }
  if (permissions.has('my_account:V')) {
    items.push({
      label: 'Akun Saya',
      group: 'Akun',
      href: '/akun',
      keywords: 'akun profil password email pemulihan sesi',
    });
  }
  return items;
}

interface ResultItem {
  id: string;
  title: string;
  subtitle?: string;
  href: Route;
}

function ResultGroup({
  title,
  icon,
  items,
  onSelect,
}: {
  title: string;
  icon: ReactNode;
  items: ResultItem[];
  onSelect: (href: Route) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        <span className="[&>svg]:size-3.5">{icon}</span>
        <span>{title}</span>
      </p>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => {
                onSelect(item.href);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
            >
              <span className="min-w-0 truncate font-medium text-foreground">{item.title}</span>
              {item.subtitle ? (
                <span className="shrink-0 truncate text-xs text-muted-foreground">
                  {item.subtitle}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Pencarian cepat lintas modul di topbar (Ctrl+K / Cmd+K).
 * Sepenuhnya patuh RBAC & dataScope: hanya memanggil endpoint modul yang diizinkan,
 * tanpa menampilkan nominal uang (K17) dan aman untuk isolasi Operator (`own_assignments`).
 */
export function GlobalSearchButton() {
  const router = useRouter();
  const { user, permissions } = useSession();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  const canClients = useCan('crm_clients', 'V');
  const canVendors = useCan('crm_vendors', 'V');
  const canInquiries = useCan('inquiry', 'V');
  const canBookings = useCan('booking', 'V');
  const canEvents = useCan('event_operations', 'V');
  const canPackages = useCan('packages', 'V');
  const canInvoices = useCan('invoice', 'V');
  const canMarketing = useCan('marketing', 'V');
  const canApprovePkgAction = useCan('packages', 'A');
  const canApprovePkgCap = useCapability('packages:approve_change');
  const canSubmitApproval = useCapability('packages:submit_approval');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(query.trim());
    }, 250);
    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);

  const activeSearch = open && debounced.length >= 2;
  const searchParams = { page: 1, limit: 5, search: debounced };

  const eventsQuery = useQuery({
    ...eventListQuery(searchParams),
    enabled: activeSearch && canEvents,
    meta: { errorToast: false },
  });
  const bookingsQuery = useQuery({
    ...bookingListQuery(searchParams),
    enabled: activeSearch && canBookings,
    meta: { errorToast: false },
  });
  const inquiriesQuery = useQuery({
    ...inquiryListQuery(searchParams),
    enabled: activeSearch && canInquiries,
    meta: { errorToast: false },
  });
  const clientsQuery = useQuery({
    ...clientListQuery(searchParams),
    enabled: activeSearch && canClients,
    meta: { errorToast: false },
  });
  const packagesQuery = useQuery({
    ...packageListQuery(searchParams),
    enabled: activeSearch && canPackages,
    meta: { errorToast: false },
  });
  const invoicesQuery = useQuery({
    ...invoiceListQuery(searchParams),
    enabled: activeSearch && canInvoices,
    meta: { errorToast: false },
  });
  const vendorsQuery = useQuery({
    ...vendorListQuery(searchParams),
    enabled: activeSearch && canVendors,
    meta: { errorToast: false },
  });
  const campaignsQuery = useQuery({
    ...campaignListQuery(searchParams),
    enabled: activeSearch && canMarketing,
    meta: { errorToast: false },
  });

  const quickLinks = useMemo(
    () =>
      allowedQuickLinks({
        role: user.role,
        dataScope: user.dataScope,
        permissions,
        canApprovePackage: canApprovePkgAction || canApprovePkgCap,
        canSubmitApproval,
      }),
    [
      user.role,
      user.dataScope,
      permissions,
      canApprovePkgAction,
      canApprovePkgCap,
      canSubmitApproval,
    ],
  );

  const filteredPages = useMemo<ResultItem[]>(() => {
    const term = query.trim().toLowerCase();
    const list = term
      ? quickLinks.filter((p) => p.keywords.includes(term))
      : quickLinks.slice(0, 6);
    return list.map((p) => ({
      id: `page:${p.href}`,
      title: p.label,
      subtitle: p.group,
      href: p.href,
    }));
  }, [quickLinks, query]);

  const eventItems = useMemo<ResultItem[]>(
    () =>
      (eventsQuery.data?.items ?? []).map((ev) => ({
        id: `event:${ev.eventId}`,
        title: ev.title,
        subtitle: `${formatDate(ev.startsAt)} · ${ev.status}`,
        href: `/events/${ev.eventId}` as Route,
      })),
    [eventsQuery.data],
  );

  const bookingItems = useMemo<ResultItem[]>(
    () =>
      (bookingsQuery.data?.items ?? []).map((bk) => ({
        id: `booking:${bk.id}`,
        title: `${bk.code} · ${bk.client.name}`,
        subtitle: bk.status,
        href: `/bookings/${bk.id}` as Route,
      })),
    [bookingsQuery.data],
  );

  const inquiryItems = useMemo<ResultItem[]>(
    () =>
      (inquiriesQuery.data?.items ?? []).map((inq) => ({
        id: `inquiry:${inq.id}`,
        title: `${inq.code} · ${inq.client.name}`,
        subtitle: inq.status,
        href: `/inquiries/${inq.id}` as Route,
      })),
    [inquiriesQuery.data],
  );

  const clientItems = useMemo<ResultItem[]>(
    () =>
      (clientsQuery.data?.items ?? []).map((client) => ({
        id: `client:${client.id}`,
        title: client.name,
        subtitle: client.code,
        href: `/clients/${client.id}` as Route,
      })),
    [clientsQuery.data],
  );

  const packageItems = useMemo<ResultItem[]>(
    () =>
      (packagesQuery.data?.items ?? []).map((pkg) => ({
        id: `package:${pkg.id}`,
        title: `${pkg.code} · ${pkg.name}`,
        subtitle: pkg.status,
        href: `/packages/${pkg.id}` as Route,
      })),
    [packagesQuery.data],
  );

  const invoiceItems = useMemo<ResultItem[]>(
    () =>
      (invoicesQuery.data?.items ?? []).map((inv) => ({
        id: `invoice:${inv.id}`,
        title: `${inv.code} · ${inv.clientName}`,
        subtitle: inv.bookingCode,
        href: `/invoices/${inv.id}` as Route,
      })),
    [invoicesQuery.data],
  );

  const vendorItems = useMemo<ResultItem[]>(
    () =>
      (vendorsQuery.data?.items ?? []).map((vendor) => ({
        id: `vendor:${vendor.id}`,
        title: vendor.name,
        ...(vendor.category ? { subtitle: vendor.category } : {}),
        href: `/vendors?search=${encodeURIComponent(vendor.name)}` as Route,
      })),
    [vendorsQuery.data],
  );

  const campaignItems = useMemo<ResultItem[]>(
    () =>
      (campaignsQuery.data?.items ?? []).map((cmp) => ({
        id: `campaign:${cmp.id}`,
        title: cmp.name,
        ...(cmp.objective ? { subtitle: cmp.objective } : {}),
        href: `/marketing/campaigns/${cmp.id}` as Route,
      })),
    [campaignsQuery.data],
  );

  const isSearching =
    activeSearch &&
    (eventsQuery.isFetching ||
      bookingsQuery.isFetching ||
      inquiriesQuery.isFetching ||
      clientsQuery.isFetching ||
      packagesQuery.isFetching ||
      invoicesQuery.isFetching ||
      vendorsQuery.isFetching ||
      campaignsQuery.isFetching);

  const totalResults =
    filteredPages.length +
    eventItems.length +
    bookingItems.length +
    inquiryItems.length +
    clientItems.length +
    packageItems.length +
    invoiceItems.length +
    vendorItems.length +
    campaignItems.length;

  const handleSelect = (href: Route) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        data-tour="global-search"
        aria-label="Pencarian cepat (Ctrl+K)"
        title="Pencarian cepat (Ctrl+K)"
        onClick={() => {
          setOpen(true);
        }}
      >
        <SearchIcon aria-hidden="true" />
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setQuery('');
            setDebounced('');
          }
        }}
      >
        <DialogContent className="gap-3 p-0 sm:max-w-xl" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>Pencarian cepat</DialogTitle>
            <DialogDescription>
              Cari halaman, acara, booking, inquiry, klien, atau paket sesuai hak akses Anda.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
            {isSearching ? (
              <Loader2Icon
                className="size-4 shrink-0 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : (
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            <Input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              placeholder={
                user.dataScope === 'own_assignments'
                  ? 'Cari Event Saya atau menu…'
                  : 'Cari acara, booking, inquiry, klien, paket, atau menu…'
              }
              className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Bersihkan pencarian"
                onClick={() => {
                  setQuery('');
                  setDebounced('');
                }}
              >
                <XIcon className="size-3.5" aria-hidden="true" />
              </Button>
            ) : (
              <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                ESC
              </kbd>
            )}
          </div>

          <div className="max-h-[60dvh] space-y-4 overflow-y-auto px-3 pb-3">
            {query.trim().length === 1 ? (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                Ketik minimal 2 karakter untuk mencari data…
              </p>
            ) : null}

            <ResultGroup
              title={query.trim() ? 'Halaman' : 'Pintasan halaman'}
              icon={<CompassIcon />}
              items={filteredPages}
              onSelect={handleSelect}
            />

            {activeSearch ? (
              <>
                <ResultGroup
                  title={user.dataScope === 'own_assignments' ? 'Event Saya' : 'Acara'}
                  icon={<ClipboardListIcon />}
                  items={eventItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Booking"
                  icon={<CalendarCheckIcon />}
                  items={bookingItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Inquiry"
                  icon={<InboxIcon />}
                  items={inquiryItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Klien"
                  icon={<ContactIcon />}
                  items={clientItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Paket"
                  icon={<PackageIcon />}
                  items={packageItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Invoice"
                  icon={<FileTextIcon />}
                  items={invoiceItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Vendor"
                  icon={<BriefcaseIcon />}
                  items={vendorItems}
                  onSelect={handleSelect}
                />
                <ResultGroup
                  title="Campaign"
                  icon={<MegaphoneIcon />}
                  items={campaignItems}
                  onSelect={handleSelect}
                />
              </>
            ) : null}

            {activeSearch && !isSearching && totalResults === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Tidak ada hasil untuk &ldquo;{debounced}&rdquo;.
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between border-t border-border bg-muted/35 px-3.5 py-2 text-[11px] text-muted-foreground">
            <span>
              {user.dataScope === 'own_assignments'
                ? 'Hanya menampilkan event & menu yang ditugaskan kepada Anda.'
                : 'Hasil disaring otomatis sesuai hak akses peran Anda.'}
            </span>
            <span className="hidden sm:inline">Pintasan: Ctrl + K</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
