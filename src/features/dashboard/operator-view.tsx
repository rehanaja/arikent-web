'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BellIcon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  InfoIcon,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { StatusBadge } from '@/components/common/status-badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { type AssignmentStatus, eventNotesQuery, eventQuery } from '@/features/events/api';
import { EventStatusBadge } from '@/features/events/event-status';
import {
  AddTechnicalNoteDialog,
  AssignmentStatusDialog,
  intervalRange,
  ReportIssueSheet,
} from '@/features/events/operator-dialogs';
import { notificationListQuery } from '@/features/notifications/api';
import { allocationListQuery } from '@/features/scheduling/api';
import type { ApiSchema } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatClock, formatDate, formatDateTime, formatDayMonth } from '@/lib/format';
import { cn } from '@/lib/utils';

import { ListCard, ListItem } from './parts';

type Dashboard = ApiSchema<'DashboardDto'>;

/**
 * Beranda khusus role Operator (Figma Desktop 75:2915 & Mobile 126:1876):
 * Tugas berikutnya, Jadwal Saya, Kesiapan tugas, dan Notifikasi tugas.
 * Tanpa nominal, harga, honor, atau data client CRM.
 */
export function OperatorDashboardView({ data }: { data: Dashboard }) {
  const canSchedule = useCan('scheduling', 'V');
  const canEvents = useCan('event_operations', 'V');
  const canCreateEvent = useCan('event_operations', 'C');
  const canEditEvent = useCan('event_operations', 'E');
  const canNotifications = useCan('notifications', 'V');

  const allocations = useQuery({
    ...allocationListQuery({ limit: 20 }),
    enabled: canSchedule,
    throwOnError: false,
  });
  const notifications = useQuery({
    ...notificationListQuery({ page: 1, limit: 3 }),
    enabled: canNotifications,
    throwOnError: false,
  });

  const upcomingEvents = data.upcomingEvents ?? [];
  const upcomingAllocations = (allocations.data?.items ?? []).filter(
    (item) => item.event.status !== 'Completed' && item.event.status !== 'Cancelled',
  );
  const nextEventId = upcomingEvents[0]?.id ?? upcomingAllocations[0]?.event.bookingEventId ?? null;

  const detail = useQuery({
    ...eventQuery(nextEventId ?? ''),
    enabled: canEvents && Boolean(nextEventId),
    throwOnError: false,
  });
  const notes = useQuery({
    ...eventNotesQuery(nextEventId ?? ''),
    enabled: canEvents && Boolean(nextEventId),
    throwOnError: false,
  });

  const nextAllocation = upcomingAllocations.find(
    (item) => item.event.bookingEventId === nextEventId,
  );
  const myTeamMember = detail.data?.team.find(
    (member) => member.allocationId === nextAllocation?.id,
  );
  const assignmentStatus = (myTeamMember?.assignmentStatus ?? 'Assigned') as AssignmentStatus;
  const event = detail.data;
  const ops = event?.operations;

  const checklistTotal = event?.checklist.length ?? 0;
  const checklistDone = event?.checklist.filter((item) => item.done).length ?? 0;
  const latestNote = notes.data?.at(-1) ?? null;

  const scheduleRows =
    upcomingAllocations.length > 0
      ? upcomingAllocations.slice(0, 3).map((item) => ({
          id: item.event.bookingEventId,
          title: item.event.title,
          startsAt: item.event.startsAt,
          range: intervalRange(item, item.event.startsAt, item.event.endsAt),
          location: item.event.location,
        }))
      : upcomingEvents.slice(0, 3).map((item) => ({
          id: item.id,
          title: item.title,
          startsAt: item.startsAt,
          range: formatClock(item.startsAt),
          location: item.location,
        }));

  const eventHref = (nextEventId ? `/events/${nextEventId}` : '/events') as Route;

  return (
    <>
      {canEvents || canSchedule ? (
        <div
          className={cn(
            'grid items-start gap-6',
            canEvents && canSchedule && 'lg:grid-cols-[728fr_352fr]',
          )}
        >
          {canEvents ? (
            <ListCard title="Tugas berikutnya" action={{ label: 'Event Saya', href: '/events' }}>
              {!nextEventId ? (
                <p className="py-3 text-sm text-muted-foreground">
                  Belum ada tugas mendatang yang ditugaskan kepada Anda.
                </p>
              ) : detail.isPending ? (
                <div className="flex flex-col gap-3 py-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : event && ops ? (
                <div className="flex flex-col gap-4 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <EventStatusBadge status={event.status} />
                    <StatusBadge tone="info" label={`Penugasan · ${assignmentStatus}`} />
                  </div>

                  <h3 className="text-base leading-6 font-semibold">{event.title}</h3>

                  <dl className="grid grid-cols-1 gap-y-2.5 text-sm sm:grid-cols-[175px_1fr] sm:gap-x-4">
                    <dt className="text-xs text-muted-foreground sm:text-sm">
                      Tanggal &amp; lokasi
                    </dt>
                    <dd className="flex flex-col items-start gap-1.5 font-medium sm:font-normal">
                      <span>
                        {formatDate(event.startsAt)}
                        {event.location ? ` · ${event.location}` : ''}
                      </span>
                      <NavigateMapsButton
                        locationMapUrl={event.locationMapUrl}
                        location={event.location}
                        size="xs"
                        showSourceHint
                      />
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">Waktu loading</dt>
                    <dd className="font-medium sm:font-normal">
                      {ops.loadingAt ? `${formatClock(ops.loadingAt)} WIB` : '—'}
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">Interval tugas</dt>
                    <dd className="font-medium sm:font-normal">
                      {nextAllocation
                        ? `${intervalRange(nextAllocation, event.startsAt, event.endsAt)} · Persiapan · perjalanan · event · bongkar`
                        : 'Persiapan · perjalanan · event · bongkar'}
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">Rundown teknis</dt>
                    <dd className="font-medium whitespace-pre-line sm:font-normal">
                      {ops.technicalRundown ?? '—'}
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">
                      Format musik &amp; kebutuhan sound
                    </dt>
                    <dd className="font-medium sm:font-normal">
                      {[ops.musicFormat, ops.technicalNeeds].filter(Boolean).join(' · ') || '—'}
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">Tim</dt>
                    <dd className="font-medium sm:font-normal">
                      {event.team.length > 0
                        ? event.team.map((member) => member.resourceName).join(' · ')
                        : '—'}
                    </dd>

                    <dt className="text-xs text-muted-foreground sm:text-sm">Kontak koordinasi</dt>
                    <dd className="font-medium sm:font-normal">
                      {[ops.contactName, ops.contactPhone].filter(Boolean).join(' · ') || '—'}
                    </dd>
                  </dl>

                  {/* Desktop (≥ sm): tombol aksi operasional sesuai hak akses (Figma 75:2915). */}
                  <div className="hidden flex-wrap gap-2 pt-1 sm:flex">
                    {canEditEvent && nextAllocation && assignmentStatus !== 'Completed' ? (
                      <AssignmentStatusDialog
                        allocationId={nextAllocation.id}
                        currentStatus={assignmentStatus}
                        location={event.location}
                        locationMapUrl={event.locationMapUrl}
                        trigger={<Button>Perbarui status penugasan</Button>}
                      />
                    ) : (
                      <Link href={eventHref} className={buttonVariants()}>
                        Buka Event Saya
                      </Link>
                    )}
                    <NavigateMapsButton
                      locationMapUrl={event.locationMapUrl}
                      location={event.location}
                      size="default"
                      className="bg-card"
                    />
                    {canCreateEvent ? (
                      <AddTechnicalNoteDialog
                        eventId={event.eventId}
                        trigger={
                          <Button variant="outline" className="bg-card">
                            Tambah catatan teknis
                          </Button>
                        }
                      />
                    ) : null}
                    {canCreateEvent && event.status !== 'Cancelled' ? (
                      <ReportIssueSheet
                        eventId={event.eventId}
                        trigger={
                          <Button variant="outline" className="bg-card">
                            Laporkan kendala
                          </Button>
                        }
                      />
                    ) : null}
                  </div>

                  {canEditEvent ? (
                    <p className="hidden text-xs text-muted-foreground sm:block">
                      Pembaruan status penugasan wajib disertai foto bukti.
                    </p>
                  ) : null}

                  {/* Mobile (< sm): banner info + tombol penuh Buka Event Saya (Figma 126:1876). */}
                  <div className="flex flex-col gap-3 sm:hidden">
                    {canEditEvent ? (
                      <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
                        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <p>Pembaruan status penugasan wajib disertai foto bukti.</p>
                      </div>
                    ) : null}
                    <div className="grid grid-cols-1 gap-2">
                      <NavigateMapsButton
                        locationMapUrl={event.locationMapUrl}
                        location={event.location}
                        variant="outline"
                        size="default"
                        className="w-full justify-center bg-card"
                      />
                      <Link href={eventHref} className={cn(buttonVariants(), 'w-full')}>
                        Buka Event Saya
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
            </ListCard>
          ) : null}

          {canSchedule ? (
            <ListCard
              title="Jadwal Saya"
              action={{ label: 'Jadwal Saya', href: '/scheduling' }}
              footer="Hanya interval event yang ditugaskan kepada Anda."
            >
              {scheduleRows.length === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">Belum ada jadwal mendatang.</p>
              ) : (
                <ul>
                  {scheduleRows.map((item) => (
                    <ListItem
                      key={item.id}
                      icon={<CalendarDaysIcon />}
                      title={`${item.title} · ${formatDayMonth(item.startsAt)}`}
                      description={`${item.range}${item.location ? ` · ${item.location}` : ''}`}
                      action={
                        canEvents
                          ? { label: 'Buka', href: `/events/${item.id}` as Route }
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </ListCard>
          ) : null}
        </div>
      ) : null}

      {canEvents || canNotifications ? (
        <div
          className={cn(
            'grid items-start gap-6',
            canEvents && canNotifications && 'lg:grid-cols-2',
          )}
        >
          {canEvents ? (
            <ListCard title="Kesiapan tugas" action={{ label: 'Event Saya', href: eventHref }}>
              <ul>
                <ListItem
                  icon={<ClipboardCheckIcon />}
                  title="Checklist kesiapan"
                  description={
                    checklistTotal > 0
                      ? `${String(checklistDone)} dari ${String(checklistTotal)} butir terpenuhi`
                      : 'Butir yang perlu disiapkan'
                  }
                  action={{ label: 'Buka', href: eventHref }}
                />
                <ListItem
                  icon={<FileTextIcon />}
                  title="Catatan teknis terakhir"
                  description={
                    latestNote
                      ? `${latestNote.createdByName} · ${formatDateTime(latestNote.createdAt)}`
                      : 'Belum ada catatan teknis'
                  }
                  action={{ label: 'Buka', href: eventHref }}
                />
              </ul>
            </ListCard>
          ) : null}

          {canNotifications ? (
            <ListCard
              title="Notifikasi tugas"
              action={{ label: 'Notifikasi', href: '/notifications' }}
              footer="Tanpa nominal, harga, honor atau data client."
            >
              {(notifications.data?.items.length ?? 0) === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">Belum ada notifikasi tugas.</p>
              ) : (
                <ul>
                  {(notifications.data?.items ?? []).map((item) => (
                    <ListItem
                      key={item.id}
                      icon={<BellIcon />}
                      title={item.title}
                      description={`${formatDateTime(item.createdAt)}${item.body ? ` · ${item.body}` : ''}`}
                      action={{ label: 'Buka', href: '/notifications' }}
                    />
                  ))}
                </ul>
              )}
            </ListCard>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
