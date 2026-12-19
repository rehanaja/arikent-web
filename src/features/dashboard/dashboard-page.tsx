'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import Link from 'next/link';
import {
  ArrowLeftRightIcon,
  CalendarCheckIcon,
  ClipboardListIcon,
  HeadphonesIcon,
  CircleAlertIcon,
  SpeakerIcon,
  TriangleAlertIcon,
  TruckIcon,
  WalletIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { buttonVariants } from '@/components/ui/button';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatClock, formatDate, formatDayMonth, formatRupiahCompact } from '@/lib/format';
import { cn } from '@/lib/utils';

import { EventStatusBadge } from '../events/event-status';
import { ListCard, ListItem, StatCard } from './parts';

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
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
            <li key={item.id} className="flex items-center gap-3 border-b border-border py-3">
              <div
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg glass-subtle [&_svg]:size-5"
              >
                <ClipboardListIcon />
              </div>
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
              <EventStatusBadge status={item.status as ApiSchema<'EventSummaryDto'>['status']} />
              {canSeeEvents ? (
                <Link
                  href={`/events/${item.id}` as Route}
                  className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-xs')}
                >
                  Buka
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </ListCard>
  );
}

export function DashboardPage() {
  const dashboard = useQuery(dashboardQuery);

  return (
    <>
      <PageHeader
        title="Beranda"
        description="Ringkasan booking, event, kapasitas, konflik, validasi dana dan finance sesuai seluruh scope."
        actions={<QuickActions />}
      />
      <QueryState query={dashboard}>
        {(data) => (
          <>
            <Kpis data={data} />
            {data.actionItems || data.resourceCapacity ? (
              <div className="grid items-start gap-6 lg:grid-cols-[728fr_352fr]">
                <ActionsCard items={data.actionItems ?? []} />
                {data.resourceCapacity ? <CapacityCard items={data.resourceCapacity} /> : <div />}
              </div>
            ) : null}
            <FinanceCard data={data} />
            {data.upcomingBookings || data.upcomingEvents ? (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                {data.upcomingBookings ? <BookingsCard items={data.upcomingBookings} /> : null}
                {data.upcomingEvents ? <EventsCard items={data.upcomingEvents} /> : null}
              </div>
            ) : null}
          </>
        )}
      </QueryState>
    </>
  );
}
