'use client';

import { useQuery } from '@tanstack/react-query';
import {
  CalendarDaysIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClipboardListIcon,
  HeadphonesIcon,
  SpeakerIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { issueListQuery } from '@/features/events/api';
import { EventStatusBadge } from '@/features/events/event-status';
import { recapListQuery } from '@/features/finance/api';
import { allocationListQuery, holdListQuery } from '@/features/scheduling/api';
import type { ApiSchema } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatClock, formatDateTime, formatDayMonth, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

import { ListCard, ListItem, StatCard } from './parts';

type Dashboard = ApiSchema<'DashboardDto'>;

/** Aksi cepat header Admin Talent & Sound (Figma 75:1778). */
export function TalentSoundActions() {
  const canIncomeExpense = useCan('income_expenses', 'C');
  const canHonorCost = useCan('honor_event_cost', 'C');
  const canExpense = canIncomeExpense && canHonorCost;
  const canSchedule = useCan('scheduling', 'C');
  if (!canExpense && !canSchedule) return null;
  return (
    <>
      {canExpense ? (
        <Link href="/transactions" className={buttonVariants({ variant: 'outline' })}>
          Catat honor/biaya event
        </Link>
      ) : null}
      {canSchedule ? (
        <Link href="/scheduling" className={buttonVariants()}>
          Susun assignment/hold
        </Link>
      ) : null}
    </>
  );
}

/**
 * Beranda khusus role Admin Talent & Sound (Figma Desktop 75:1778 & Mobile 126:1296):
 * 4 KPI operasional, Konflik & hold, Kapasitas resource, Kesiapan event, Kendala lapangan,
 * dan Rekap honor & biaya event — dalam scope.
 */
export function TalentSoundDashboardView({ data }: { data: Dashboard }) {
  const canSchedule = useCan('scheduling', 'V');
  const canEvents = useCan('event_operations', 'V');
  const canRecap = useCan('honor_event_cost', 'V');

  const allocations = useQuery({
    ...allocationListQuery({ limit: 100 }),
    enabled: canSchedule,
    throwOnError: false,
  });
  const holds = useQuery({
    ...holdListQuery({ page: 1, limit: 10, status: 'Aktif' }),
    enabled: canSchedule,
    throwOnError: false,
  });
  const openIssues = useQuery({
    ...issueListQuery({ page: 1, limit: 5, open: 'true' }),
    enabled: canEvents,
    throwOnError: false,
  });
  const recap = useQuery({
    ...recapListQuery({ page: 1, limit: 100 }),
    enabled: canRecap,
    throwOnError: false,
  });

  const upcomingEvents = data.upcomingEvents ?? [];
  const activeAllocations = (allocations.data?.items ?? []).filter(
    (item) =>
      !item.releasedAt && item.event.status !== 'Completed' && item.event.status !== 'Cancelled',
  );
  const hardConflicts = activeAllocations.filter((item) => Boolean(item.overrideReason));
  const potentialConflicts = activeAllocations.filter(
    (item) => item.incomplete && !item.overrideReason,
  );
  const activeHolds = holds.data?.items ?? [];

  // Event mendatang yang belum Ready (atau memiliki alokasi interval belum lengkap).
  const incompleteEvents = new Set<string>([
    ...upcomingEvents
      .filter((event) => event.status === 'Scheduled' || event.status === 'Preparing')
      .map((event) => event.id),
    ...potentialConflicts.map((item) => item.event.bookingEventId),
  ]).size;

  const conflictTotal =
    (data.scheduleConflicts?.hard ?? 0) + (data.scheduleConflicts?.potential ?? 0);

  const recapTotals = (recap.data?.items ?? []).reduce(
    (acc, row) => ({
      honor: acc.honor + row.honor,
      vendor: acc.vendor + row.vendor,
      operasional: acc.operasional + row.operasional,
    }),
    { honor: 0, vendor: 0, operasional: 0 },
  );

  const resources = data.resourceCapacity ?? [];

  return (
    <>
      {canEvents || canSchedule ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
          {canEvents ? (
            <>
              <StatCard
                label="Event mendatang"
                value={data.upcomingEventCount ?? upcomingEvents.length}
                note="Dalam scope operasional"
              />
              <StatCard
                label="Resource belum lengkap"
                value={incompleteEvents}
                note="Menghalangi status Ready"
              />
            </>
          ) : null}
          {canSchedule ? (
            <StatCard
              label="Konflik jadwal"
              value={conflictTotal}
              note="Hard & potential conflict"
            />
          ) : null}
          {canEvents ? (
            <StatCard
              label="Kendala lapangan"
              value={data.openIssues ?? openIssues.data?.meta.total ?? 0}
              note="Issue Reported"
            />
          ) : null}
        </div>
      ) : null}

      {canSchedule ? (
        <div className="grid items-start gap-6 lg:grid-cols-[728fr_352fr]">
          <ListCard
            title="Konflik & hold"
            action={{ label: 'Scheduling', href: '/scheduling' }}
            footer="Hard conflict memblokir simpan normal; override hanya Owner. Operator tidak boleh di dua event bersamaan."
          >
            {hardConflicts.length === 0 &&
            potentialConflicts.length === 0 &&
            activeHolds.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                Tidak ada konflik jadwal atau schedule hold aktif.
              </p>
            ) : (
              <ul>
                {hardConflicts.slice(0, 2).map((item) => (
                  <ListItem
                    key={`hard-${item.id}`}
                    icon={<TriangleAlertIcon />}
                    title={`${item.resourceName} · ${item.event.title}`}
                    description={item.overrideReason ?? 'Dua penugasan dengan interval bertabrakan'}
                    badge={{ tone: 'error', label: 'Hard conflict' }}
                    action={{ label: 'Selesaikan', href: '/scheduling' }}
                  />
                ))}
                {potentialConflicts.slice(0, 2).map((item) => (
                  <ListItem
                    key={`pot-${item.id}`}
                    icon={<TriangleAlertIcon />}
                    title={`${item.resourceName} · ${item.event.title}`}
                    description="Data perjalanan Belum Lengkap — jarak tidak ditebak"
                    badge={{ tone: 'warning', label: 'Potential conflict' }}
                    action={{
                      label: 'Lengkapi',
                      href: (canEvents
                        ? `/events/${item.event.bookingEventId}`
                        : '/scheduling') as Route,
                    }}
                  />
                ))}
                {activeHolds.slice(0, 2).map((hold) => (
                  <ListItem
                    key={`hold-${hold.id}`}
                    icon={<CalendarDaysIcon />}
                    title={`Schedule Hold · ${hold.resourceName}`}
                    description={`Berakhir ${formatDateTime(hold.expiresAt)} · ${hold.inquiryCode}`}
                    badge={{ tone: 'info', label: 'Aktif' }}
                    action={{ label: 'Buka', href: '/scheduling' }}
                  />
                ))}
              </ul>
            )}
          </ListCard>

          <ListCard
            title="Kapasitas resource"
            action={{ label: 'Scheduling', href: '/scheduling' }}
          >
            {resources.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                Belum ada set sound atau operator aktif.
              </p>
            ) : (
              <ul>
                {resources.map((item) => (
                  <ListItem
                    key={`${item.kind}:${item.name}`}
                    icon={item.kind === 'asset' ? <SpeakerIcon /> : <HeadphonesIcon />}
                    title={item.kind === 'asset' ? item.name : `Operator · ${item.name}`}
                    description={
                      item.nextStartsAt
                        ? `Interval berikutnya · ${formatDayMonth(item.nextStartsAt)} · ${formatClock(item.nextStartsAt)}`
                        : 'Ketersediaan dihitung dari interval'
                    }
                  />
                ))}
              </ul>
            )}
          </ListCard>
        </div>
      ) : null}

      {canEvents ? (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ListCard title="Kesiapan event" action={{ label: 'Event Operations', href: '/events' }}>
            {upcomingEvents.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada event mendatang.</p>
            ) : (
              <ul>
                {upcomingEvents.slice(0, 3).map((item) => {
                  const needsOperator = item.team.length === 0 && item.status !== 'Ready';
                  const subtitle =
                    item.status === 'Ready'
                      ? 'Checklist K08 dan tim lengkap'
                      : needsOperator
                        ? 'Kebutuhan operator belum terpenuhi'
                        : `Tim ${item.team.join(', ')}${item.location ? ` · ${item.location}` : ''}`;
                  return (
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
                            {item.title} · {formatDayMonth(item.startsAt)}
                          </p>
                          <p className="truncate text-xs leading-4 text-secondary-foreground">
                            {subtitle}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <EventStatusBadge
                            status={item.status as ApiSchema<'EventSummaryDto'>['status']}
                          />
                        </div>
                      </div>
                      <Link
                        href={`/events/${item.id}` as Route}
                        className={cn(
                          buttonVariants({ variant: 'ghost', size: 'sm' }),
                          'shrink-0 px-2 text-xs text-muted-foreground sm:px-3 sm:text-foreground',
                        )}
                      >
                        <span className="sr-only sm:not-sr-only">
                          {needsOperator ? 'Tugaskan' : 'Buka'}
                        </span>
                        <ChevronRightIcon className="size-5 sm:hidden" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </ListCard>

          <ListCard
            title="Kendala lapangan"
            action={{ label: 'Event Operations', href: '/issues' }}
          >
            {(openIssues.data?.items.length ?? 0) === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">
                Tidak ada kendala lapangan yang terbuka.
              </p>
            ) : (
              <ul>
                {(openIssues.data?.items ?? []).slice(0, 3).map((issue) => (
                  <ListItem
                    key={issue.id}
                    icon={<CircleAlertIcon />}
                    title={`${issue.eventTitle} · ${issue.title}`}
                    description={`Dilaporkan ${issue.reportedByName} · ${formatDateTime(issue.createdAt)}`}
                    badge={{ tone: 'error', label: 'Issue Reported' }}
                    action={{ label: 'Tindak lanjut', href: `/events/${issue.eventId}` as Route }}
                  />
                ))}
              </ul>
            )}
          </ListCard>
        </div>
      ) : null}

      {canRecap ? (
        <ListCard
          title="Rekap honor & biaya event — dalam scope"
          action={{ label: 'Honor & Event Cost Recap', href: '/honor-recap' }}
          footer="Mencatat bukan memvalidasi atau membayar; tanpa pemasukan client atau ringkasan organisasi."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <StatCard
              subtle
              label="Honor dicatat"
              value={formatRupiah(recapTotals.honor)}
              note="Talent/crew per event"
            />
            <StatCard
              subtle
              label="Biaya vendor dicatat"
              value={formatRupiah(recapTotals.vendor)}
              note="Vendor Usage terkait event"
            />
            <StatCard
              subtle
              label="Biaya operasional event"
              value={formatRupiah(recapTotals.operasional)}
              note="Pengeluaran event lain"
            />
          </div>
        </ListCard>
      ) : null}
    </>
  );
}
