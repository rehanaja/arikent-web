'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import {
  ArrowLeftRightIcon,
  CalendarCheckIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClipboardListIcon,
  HeadphonesIcon,
  SpeakerIcon,
  TriangleAlertIcon,
  TruckIcon,
  WalletIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { buttonVariants } from '@/components/ui/button';
import { OnboardingBanner } from '@/features/help';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { useCan, useSession } from '@/lib/auth';
import { formatClock, formatDate, formatDayMonth, formatRupiahCompact } from '@/lib/format';
import { cn } from '@/lib/utils';

import { EventStatusBadge } from '../events/event-status';
import { DpCorrectionCard, InquiryCard, InvoiceCard } from './client-vendor-cards';
import { MarketingActions, MarketingDashboardView } from './marketing-view';
import { OperatorDashboardView } from './operator-view';
import { ListCard, ListItem, StatCard } from './parts';
import { TalentSoundActions, TalentSoundDashboardView } from './talent-sound-view';

type Dashboard = ApiSchema<'DashboardDto'>;
type Action = ApiSchema<'DashboardActionDto'>;

const dashboardQuery = {
  queryKey: ['dashboard'] as const,
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    unwrap(api.GET('/api/v1/dashboard', { signal })),
};

interface ActionRow {
  icon: ReactNode;
  title: string;
  description: string;
  badge: { tone: 'warning' | 'info' | 'error'; label: string };
  action: { label: string; href: Route };
}

/** Teks tiap jenis pekerjaan; jumlahnya ditambahkan ke judul. */
const ACTION_ROWS: Record<Action['kind'], Omit<ActionRow, 'title'> & { title: string }> = {
  dp_verification: {
    icon: <WalletIcon />,
    title: 'Verifikasi DP inquiry',
    description: 'Dana dan kesesuaian kebijakan DP',
    badge: { tone: 'warning', label: 'Waiting for DP' },
    action: { label: 'Verifikasi', href: '/down-payments' },
  },
  transaction_validation: {
    icon: <ArrowLeftRightIcon />,
    title: 'Validasi transaksi',
    description: 'Pemasukan/pengeluaran dicatat',
    badge: { tone: 'info', label: 'Dicatat' },
    action: { label: 'Tinjau', href: '/transactions' },
  },
  schedule_conflict: {
    icon: <TriangleAlertIcon />,
    title: 'Hard conflict perlu keputusan',
    description: 'Scheduling · override beralasan',
    badge: { tone: 'error', label: 'Hard conflict' },
    action: { label: 'Tinjau', href: '/scheduling' },
  },
  potential_conflict: {
    icon: <TriangleAlertIcon />,
    title: 'Potential conflict perlu tindak lanjut',
    description: 'Scheduling · interval belum lengkap',
    badge: { tone: 'warning', label: 'Potential conflict' },
    action: { label: 'Tinjau', href: '/scheduling' },
  },
  vendor_commitment: {
    icon: <TruckIcon />,
    title: 'Persetujuan komitmen vendor',
    description: 'Vendor Usage',
    badge: { tone: 'info', label: 'Diajukan' },
    action: { label: 'Tinjau', href: '/vendor-usages' },
  },
  issue_reported: {
    icon: <CircleAlertIcon />,
    title: 'Kendala operasional dilaporkan',
    description: 'Event Operations',
    badge: { tone: 'error', label: 'Issue Reported' },
    action: { label: 'Buka', href: '/issues' },
  },
};

function QuickActions() {
  const canInquiry = useCan('inquiry', 'C');
  const canDp = useCan('payment_tracking', 'A');
  const canTransaction = useCan('income_expenses', 'A');
  const verifyHref: Route | null = canDp
    ? '/down-payments'
    : canTransaction
      ? '/transactions'
      : null;
  if (!canInquiry && !verifyHref) return null;
  return (
    <>
      {canInquiry ? (
        <Link href="/inquiries" className={buttonVariants({ variant: 'outline' })}>
          Buat inquiry
        </Link>
      ) : null}
      {verifyHref ? (
        <Link href={verifyHref} className={buttonVariants()}>
          Verifikasi DP/transaksi
        </Link>
      ) : null}
    </>
  );
}

function Kpis({ data }: { data: Dashboard }) {
  const cards: { label: string; value: number | undefined; note: string }[] = [
    { label: 'Booking mendatang', value: data.upcomingBookingCount, note: 'Status Confirmed' },
    { label: 'Event mendatang', value: data.upcomingEventCount, note: 'Scheduled hingga Ready' },
    {
      label: 'Konflik jadwal',
      value:
        data.scheduleConflicts && data.scheduleConflicts.hard + data.scheduleConflicts.potential,
      note: 'Hard & potential conflict',
    },
    { label: 'Menunggu validasi', value: data.pendingValidation, note: 'DP dan transaksi Dicatat' },
  ];
  const shown = cards.filter((card) => card.value !== undefined);
  if (shown.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
      {shown.map((card) => (
        <StatCard key={card.label} label={card.label} value={card.value} note={card.note} />
      ))}
    </div>
  );
}

function ActionsCard({ items }: { items: Action[] }) {
  return (
    <ListCard title="Perlu tindakan Anda" action={{ label: 'Lihat semua', href: '/notifications' }}>
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Tidak ada pekerjaan yang menunggu.</p>
      ) : (
        <ul>
          {items.map(({ kind, count }) => {
            const row = ACTION_ROWS[kind];
            return (
              <ListItem
                key={kind}
                icon={row.icon}
                title={row.title}
                description={`${row.description} · ${String(count)} menunggu`}
                badge={row.badge}
                action={row.action}
              />
            );
          })}
        </ul>
      )}
    </ListCard>
  );
}

function CapacityCard({ items }: { items: ApiSchema<'DashboardResourceDto'>[] }) {
  const assets = items.filter((item) => item.kind === 'asset').length;
  const operators = items.length - assets;
  return (
    <ListCard
      title="Kapasitas resource"
      action={{ label: 'Scheduling', href: '/scheduling' }}
      footer={`${String(assets)} set sound dan ${String(operators)} operator dihitung terpisah.`}
    >
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          Belum ada set sound atau operator aktif.
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <ListItem
              key={`${item.kind}:${item.name}`}
              icon={item.kind === 'asset' ? <SpeakerIcon /> : <HeadphonesIcon />}
              title={item.kind === 'asset' ? item.name : `Operator · ${item.name}`}
              description={`${item.kind === 'asset' ? 'Interval' : 'Penugasan'} berikutnya · ${
                item.nextStartsAt
                  ? `${formatDayMonth(item.nextStartsAt)} · ${formatClock(item.nextStartsAt)}`
                  : 'belum ada jadwal'
              }`}
            />
          ))}
        </ul>
      )}
    </ListCard>
  );
}

function FinanceCard({ data }: { data: Dashboard }) {
  const finance = data.finance;
  const canReports = useCan('financial_reports', 'V');
  if (!finance) return null;
  const unvalidated = finance.unvalidated
    .filter((row) => row.status === 'Dicatat' || row.status === 'Perlu Koreksi')
    .reduce((sum, row) => sum + row.count, 0);
  return (
    <ListCard
      title="Ringkasan finance — dana tervalidasi"
      action={canReports ? { label: 'Financial Reports', href: '/reports' } : undefined}
      footer={`Transaksi belum tervalidasi ditampilkan terpisah dan tidak digabung ke angka realisasi · Belum tervalidasi: ${String(unvalidated)} transaksi`}
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          subtle
          label="Pemasukan bruto tervalidasi"
          value={formatRupiahCompact(finance.grossIncome)}
          note="Menurut tanggal penerimaan dana"
        />
        <StatCard
          subtle
          label="Refund tervalidasi"
          value={formatRupiahCompact(finance.refunds)}
          note="Subtotal tersendiri"
        />
        <StatCard
          subtle
          label="Pengeluaran operasional tervalidasi"
          value={formatRupiahCompact(finance.operatingExpense)}
          note="Honor, vendor, biaya event"
        />
        <StatCard
          subtle
          label="Selisih realisasi"
          value={formatRupiahCompact(finance.net)}
          note="Bruto − refund − pengeluaran"
        />
      </div>
    </ListCard>
  );
}

function BookingsCard({ items }: { items: ApiSchema<'DashboardBookingDto'>[] }) {
  return (
    <ListCard title="Booking mendatang" action={{ label: 'Booking', href: '/bookings' }}>
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Belum ada booking mendatang.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <ListItem
              key={item.id}
              icon={<CalendarCheckIcon />}
              title={`${item.code} · ${item.clientName}`}
              description={`${formatDate(item.startsAt)}${item.location ? ` · ${item.location}` : ''}`}
              badge={{ tone: 'success', label: item.status }}
              action={{ label: 'Buka', href: `/bookings/${item.id}` as Route }}
            />
          ))}
        </ul>
      )}
    </ListCard>
  );
}

function EventsCard({ items }: { items: ApiSchema<'DashboardEventDto'>[] }) {
  const canSeeEvents = useCan('event_operations', 'V');
  return (
    <ListCard
      title="Event mendatang"
      action={canSeeEvents ? { label: 'Event Operations', href: '/events' } : undefined}
    >
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Belum ada acara terjadwal.</p>
      ) : (
        <ul>
          {items.slice(0, 3).map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 border-b border-border py-3 last:border-b-0"
            >
              <div
                aria-hidden="true"
                className="hidden size-9 shrink-0 items-center justify-center rounded-lg glass-subtle sm:flex [&_svg]:size-5"
              >
                <ClipboardListIcon />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="truncate text-sm leading-5 font-medium">
                    {item.title}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                  <p className="truncate text-xs leading-4 text-secondary-foreground">
                    {formatDayMonth(item.startsAt)}
                    {item.team.length > 0 ? ` · Tim ${item.team.join(', ')}` : ''}
                  </p>
                </div>
                <div className="shrink-0">
                  <EventStatusBadge
                    status={item.status as ApiSchema<'EventSummaryDto'>['status']}
                  />
                </div>
              </div>
              {canSeeEvents ? (
                <Link
                  href={`/events/${item.id}` as Route}
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                    'shrink-0 px-2 text-xs text-muted-foreground sm:px-3 sm:text-foreground',
                  )}
                >
                  <span className="sr-only sm:not-sr-only">Buka</span>
                  <ChevronRightIcon className="size-5 sm:hidden" aria-hidden="true" />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </ListCard>
  );
}

/** Aksi cepat Admin Client & Vendor: catat pembayaran dan tambah inquiry. */
function ClientVendorActions() {
  const canInquiry = useCan('inquiry', 'C');
  const canPayment = useCan('payment_tracking', 'C');
  return (
    <>
      {canPayment ? (
        <Link href="/payments" className={buttonVariants({ variant: 'outline' })}>
          Catat DP/pembayaran
        </Link>
      ) : null}
      {canInquiry ? (
        <Link href="/inquiries" className={buttonVariants()}>
          Tambah inquiry
        </Link>
      ) : null}
    </>
  );
}

function ClientVendorKpis({ data }: { data: Dashboard }) {
  const canInquiry = useCan('inquiry', 'V');
  const canPayment = useCan('payment_tracking', 'V');
  const canInvoice = useCan('invoice', 'V');
  const hasAny =
    (canInquiry && data.followUpInquiryCount !== undefined) ||
    (canPayment &&
      (data.dpAwaitingVerification !== undefined || data.dpNeedingCorrection !== undefined)) ||
    (canInvoice && Boolean(data.outstandingInvoices));
  if (!hasAny) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
      {canInquiry && data.followUpInquiryCount !== undefined ? (
        <StatCard
          label="Inquiry perlu follow-up"
          value={data.followUpInquiryCount}
          note="Baru dan Ditindaklanjuti"
        />
      ) : null}
      {canPayment && data.dpAwaitingVerification !== undefined ? (
        <StatCard
          label="DP menunggu verifikasi"
          value={data.dpAwaitingVerification}
          note="Diverifikasi Owner"
        />
      ) : null}
      {canPayment && data.dpNeedingCorrection !== undefined ? (
        <StatCard
          label="DP perlu koreksi"
          value={data.dpNeedingCorrection}
          note="Dikembalikan Owner"
        />
      ) : null}
      {canInvoice && data.outstandingInvoices ? (
        <StatCard
          label="Invoice bersisa"
          value={data.outstandingInvoices.count}
          note="Unpaid dan Partially Paid"
        />
      ) : null}
    </div>
  );
}

function ClientVendorView({ data }: { data: Dashboard }) {
  const canInquiry = useCan('inquiry', 'V');
  const canPayment = useCan('payment_tracking', 'V');
  const canBooking = useCan('booking', 'V');
  const canInvoice = useCan('invoice', 'V');

  const showInquiry = canInquiry && data.followUpInquiries !== undefined;
  const showDp = canPayment && data.dpCorrections !== undefined;
  const showBookings = canBooking && data.upcomingBookings !== undefined;
  const showInvoices = canInvoice && Boolean(data.outstandingInvoices);

  return (
    <>
      <ClientVendorKpis data={data} />
      {showInquiry || showDp ? (
        <div
          className={cn(
            'grid items-start gap-6',
            showInquiry && showDp && 'lg:grid-cols-[728fr_352fr]',
          )}
        >
          {showInquiry ? <InquiryCard items={data.followUpInquiries ?? []} /> : null}
          {showDp ? <DpCorrectionCard items={data.dpCorrections ?? []} /> : null}
        </div>
      ) : null}
      {showBookings || showInvoices ? (
        <div
          className={cn('grid items-start gap-6', showBookings && showInvoices && 'lg:grid-cols-2')}
        >
          {showBookings ? <BookingsCard items={data.upcomingBookings ?? []} /> : null}
          {showInvoices && data.outstandingInvoices ? (
            <InvoiceCard items={data.outstandingInvoices.items} />
          ) : null}
        </div>
      ) : null}
    </>
  );
}

/** Angka tambahan untuk role tanpa desain Beranda sendiri (mis. Admin Marketing). */
function ExtraStats({ data }: { data: Dashboard }) {
  const cards: [string, number | undefined, string][] = [
    ['Campaign aktif', data.marketing?.activeCampaigns, 'Belum berakhir'],
    ['Konten 7 hari ke depan', data.marketing?.contentsThisWeek, 'Content schedule'],
    ['Biaya acara bulan ini', data.eventCostThisMonth, 'Belum dibatalkan'],
    ['Notifikasi belum dibaca', data.unreadNotifications, 'Lihat di Notifikasi'],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
      {cards
        .filter(([, value]) => value !== undefined)
        .map(([label, value, note]) => (
          <StatCard
            key={label}
            label={label}
            value={label === 'Biaya acara bulan ini' ? formatRupiahCompact(value ?? 0) : value}
            note={note}
          />
        ))}
    </div>
  );
}

export function DashboardPage() {
  const dashboard = useQuery(dashboardQuery);
  const { user } = useSession();
  const isOwner = user.isSuperAdmin || user.role === 'owner';
  const isOperator = user.dataScope === 'own_assignments' || user.role === 'operator';
  const isTalentSound = user.role === 'admin_talent_sound';
  const isMarketing = user.role === 'admin_marketing';
  // Setiap role memakai susunan Beranda masing-masing sesuai desain Figma dan hak aktifnya.
  const clientVendor =
    user.role === 'admin_client_vendor' ||
    (!isOwner &&
      !isOperator &&
      !isTalentSound &&
      !isMarketing &&
      dashboard.data?.followUpInquiries !== undefined);

  return (
    <>
      <PageHeader
        title="Beranda"
        description={
          isOperator
            ? 'Ringkasan tugas Anda sendiri.'
            : isMarketing
              ? 'Aktivitas campaign, ide dan kalender konten serta paket/promo yang relevan.'
              : isTalentSound
                ? 'Event mendatang, resource belum lengkap, konflik, kendala lapangan dan rekap honor/biaya operasional dalam scope.'
                : clientVendor
                  ? 'Inquiry perlu tindak lanjut, DP dicatat atau perlu koreksi, booking mendatang serta invoice dan sisa pembayaran.'
                  : 'Ringkasan booking, event, kapasitas, konflik, validasi dana dan finance sesuai seluruh scope.'
        }
        actions={
          isOperator ? null : isMarketing ? (
            <MarketingActions />
          ) : isTalentSound ? (
            <TalentSoundActions />
          ) : clientVendor ? (
            <ClientVendorActions />
          ) : (
            <QuickActions />
          )
        }
      />
      <OnboardingBanner />
      <QueryState query={dashboard}>
        {(data) => {
          return (
            <>
              {isOperator ? (
                <OperatorDashboardView data={data} />
              ) : isMarketing ? (
                <>
                  <MarketingDashboardView data={data} />
                  <FinanceCard data={data} />
                </>
              ) : isTalentSound ? (
                <>
                  <TalentSoundDashboardView data={data} />
                  <FinanceCard data={data} />
                </>
              ) : clientVendor ? (
                <>
                  <ClientVendorView data={data} />
                  <FinanceCard data={data} />
                </>
              ) : (
                <>
                  <Kpis data={data} />
                  {isOwner ? null : <ExtraStats data={data} />}
                  {data.actionItems || data.resourceCapacity ? (
                    <div className="grid items-start gap-6 lg:grid-cols-[728fr_352fr]">
                      <ActionsCard items={data.actionItems ?? []} />
                      {data.resourceCapacity ? (
                        <CapacityCard items={data.resourceCapacity} />
                      ) : (
                        <div />
                      )}
                    </div>
                  ) : null}
                  <FinanceCard data={data} />
                  {data.upcomingBookings || data.upcomingEvents ? (
                    <div className="grid items-start gap-6 lg:grid-cols-2">
                      {data.upcomingBookings ? (
                        <BookingsCard items={data.upcomingBookings} />
                      ) : null}
                      {data.upcomingEvents ? <EventsCard items={data.upcomingEvents} /> : null}
                    </div>
                  ) : null}
                </>
              )}
            </>
          );
        }}
      </QueryState>
    </>
  );
}
