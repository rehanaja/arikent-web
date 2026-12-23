'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightIcon, InfoIcon } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { toast } from 'sonner';

import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { allocationListQuery } from '@/features/scheduling/api';
import { ErrorCode, isApiError } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatClock, formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

import {
  addNote,
  assignmentHistoryQuery,
  type AssignmentStatus,
  attachmentUrl,
  type EventDetail,
  eventKeys,
  eventNotesQuery,
  eventQuery,
  FLOW_STATUSES,
  issueListQuery,
  photoUrl,
} from './api';
import { EventStatusBadge } from './event-status';
import {
  AssignmentStatusDialog,
  AssignmentStatusPills,
  intervalRange,
  OperatorEventStatusDialog,
  ReportIssueSheet,
} from './operator-dialogs';

type TabKey = 'detail' | 'kontak' | 'catatan';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'detail', label: 'Detail teknis' },
  { key: 'kontak', label: 'Kontak koordinasi' },
  { key: 'catatan', label: 'Catatan & kendala' },
];

/** Layar 6 (Figma 112:8156): "Event tidak tersedia — Penugasan dicabut". */
function RevokedEventView() {
  return (
    <>
      <PageHeader
        title="Event tidak tersedia"
        description="Anda tidak memiliki akses ke event ini."
      />
      <Section title="Penugasan dicabut">
        <p className="text-sm text-secondary-foreground">
          Penugasan Anda untuk event ini telah dicabut, sehingga detail dan lampirannya tidak lagi
          dapat dibuka.
        </p>
        <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Tautan langsung, pencarian dan notifikasi lama tidak menampilkan detail event. Catatan
            yang sudah Anda buat tetap tersimpan untuk pihak berizin (Q14 #5).
          </p>
        </div>
        <div>
          <Link href="/events" className={buttonVariants()}>
            Kembali ke Event Saya
          </Link>
        </div>
      </Section>
    </>
  );
}

/** Stepper horizontal status event (Figma 112:6786). */
function EventStatusStepper({ status }: { status: EventDetail['status'] }) {
  return (
    <Section title="Status event">
      <ol className="flex flex-wrap items-center gap-2">
        {FLOW_STATUSES.map((step, index) => {
          const current = step === status;
          return (
            <li key={step} className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={cn(
                  'flex min-h-14 min-w-28 flex-1 flex-col justify-center rounded-xl border px-3 py-2 text-sm',
                  current
                    ? 'border-primary bg-selected/60 font-semibold text-foreground'
                    : 'border-border bg-card/50 text-muted-foreground',
                )}
              >
                <span>{step}</span>
                {current ? (
                  <span className="text-xs font-normal text-primary">Saat ini</span>
                ) : null}
              </div>
              {index < FLOW_STATUSES.length - 1 ? (
                <ArrowRightIcon
                  className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                  aria-hidden="true"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      {status === 'Issue Reported' || status === 'Cancelled' ? (
        <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
          <span>Status aktual saat ini:</span>
          <EventStatusBadge status={status} />
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Anda dapat memperbarui status operasional. Pembatalan hanya oleh Owner atau pemegang hak
        pembatalan.
      </p>
    </Section>
  );
}

/** Tab 3 (Figma 112:7880): Catatan & kendala + form inline "Tambah catatan teknis". */
function NotesAndIssuesTab({ event }: { event: EventDetail }) {
  const canCreate = useCan('event_operations', 'C');
  const notes = useQuery(eventNotesQuery(event.eventId));
  const issues = useQuery(issueListQuery({ page: 1, limit: 100, eventId: event.eventId }));
  const [body, setBody] = useState('');
  const noteId = useId();
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: () => addNote(event.eventId, { body: body.trim() }),
    onSuccess: async () => {
      toast.success('Catatan teknis disimpan');
      setBody('');
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  type Entry =
    | {
        kind: 'note';
        id: string;
        createdAt: string;
        title: string;
        body: string;
        meta: string;
      }
    | {
        kind: 'issue';
        id: string;
        createdAt: string;
        title: string;
        description: string;
        meta: string;
        resolvedAt: string | null;
        resolutionNote: string | null;
        resolvedByName: string | null;
        hasAttachment: boolean;
      };

  const entries: Entry[] = [
    ...(notes.data ?? []).map((note) => ({
      kind: 'note' as const,
      id: `note-${note.id}`,
      createdAt: note.createdAt,
      title: note.correctsId ? 'Koreksi catatan teknis' : 'Catatan teknis',
      body: note.body,
      meta: `${note.createdByName} · ${formatDateTime(note.createdAt)}`,
    })),
    ...(issues.data?.items ?? []).map((issue) => ({
      kind: 'issue' as const,
      id: `issue-${issue.id}`,
      createdAt: issue.createdAt,
      title: `Kendala · ${issue.title}`,
      description: issue.description,
      meta: `${issue.reportedByName} · ${formatDateTime(issue.createdAt)}`,
      resolvedAt: issue.resolvedAt,
      resolutionNote: issue.resolution,
      resolvedByName: issue.resolvedByName,
      hasAttachment: issue.hasAttachment,
    })),
  ].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
      <Section title="Catatan & kendala">
        {notes.isPending || issues.isPending ? (
          <p className="text-sm text-muted-foreground">Memuat catatan dan kendala…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada catatan atau kendala.</p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((entry) =>
              entry.kind === 'note' ? (
                <li key={entry.id} className="flex flex-col gap-1 py-3 first:pt-0">
                  <p className="text-sm font-medium">{entry.title}</p>
                  <p className="text-sm break-words whitespace-pre-line text-foreground/90">
                    {entry.body}
                  </p>
                  <p className="text-xs text-muted-foreground">{entry.meta}</p>
                </li>
              ) : (
                <li key={entry.id} className="flex flex-col gap-2 py-3 first:pt-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{entry.title}</p>
                      <p className="text-sm break-words whitespace-pre-line text-foreground/90">
                        {entry.description}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {entry.meta}
                        {entry.hasAttachment ? (
                          <>
                            {' · '}
                            <a
                              className="underline underline-offset-4"
                              href={attachmentUrl(entry.id.replace('issue-', ''))}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Lampiran
                            </a>
                          </>
                        ) : null}
                      </p>
                    </div>
                    <StatusBadge
                      tone={entry.resolvedAt ? 'success' : 'error'}
                      label={entry.resolvedAt ? 'Terselesaikan' : 'Issue Reported'}
                    />
                  </div>
                  {entry.resolvedAt ? (
                    <div className="rounded-lg bg-secondary/50 px-3 py-2 text-xs">
                      <p className="font-medium text-foreground">Tindak lanjut</p>
                      {entry.resolutionNote ? (
                        <p className="text-foreground/90">{entry.resolutionNote}</p>
                      ) : null}
                      <p className="text-muted-foreground">
                        {entry.resolvedByName ?? 'Tim'} · {formatDateTime(entry.resolvedAt)}
                      </p>
                    </div>
                  ) : null}
                </li>
              ),
            )}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">
          Catatan lama tidak dapat dihapus; koreksi ditambahkan sebagai entri baru (Q06 #5).
        </p>
      </Section>

      {canCreate ? (
        <Section title="Tambah catatan teknis">
          <form
            className="flex flex-col gap-3"
            onSubmit={(submitEvent) => {
              submitEvent.preventDefault();
              if (body.trim() && !save.isPending) save.mutate();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={noteId}>Catatan</Label>
              <Textarea
                id={noteId}
                rows={4}
                maxLength={2000}
                placeholder="Tulis catatan teknis"
                value={body}
                onChange={(changeEvent) => {
                  setBody(changeEvent.target.value);
                }}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={!body.trim() || save.isPending}>
                {save.isPending ? 'Menyimpan…' : 'Simpan catatan'}
              </Button>
            </div>
          </form>
        </Section>
      ) : null}
    </div>
  );
}

/** Detail Event Saya khusus Operator (Figma Desktop 112:6786 – 112:8316). */
export function OperatorEventDetail({ id }: { id: string }) {
  const [tab, setTab] = useState<TabKey>('detail');
  const canEdit = useCan('event_operations', 'E');
  const canReport = useCan('event_operations', 'C');
  const canSchedule = useCan('scheduling', 'V');

  const detail = useQuery({ ...eventQuery(id), throwOnError: false });
  const allocations = useQuery({
    ...allocationListQuery({ limit: 100 }),
    enabled: canSchedule,
    throwOnError: false,
  });

  const myAllocation = allocations.data?.items.find((item) => item.event.bookingEventId === id);
  const assignmentHistory = useQuery({
    ...assignmentHistoryQuery(myAllocation?.id ?? ''),
    enabled: Boolean(myAllocation?.id),
    throwOnError: false,
  });

  if (
    detail.isError &&
    isApiError(detail.error) &&
    (detail.error.code === ErrorCode.FORBIDDEN || detail.error.code === ErrorCode.NOT_FOUND)
  ) {
    return <RevokedEventView />;
  }

  return (
    <QueryState query={detail}>
      {(event) => {
        const ops = event.operations;
        const myTeamMember = event.team.find((member) => member.allocationId === myAllocation?.id);
        const currentAssignmentStatus = (assignmentHistory.data?.at(-1)?.status ??
          myTeamMember?.assignmentStatus ??
          'Assigned') as AssignmentStatus;
        const hasNextEventStatus = Boolean(
          FLOW_STATUSES.find((status) => status === event.nextStatus),
        );
        const teamNames = event.team.map((member) => member.resourceName).join(' · ');

        return (
          <>
            <PageHeader
              title={event.title}
              description={
                <span className="flex flex-col gap-2">
                  <span>Detail teknis event yang ditugaskan.</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <EventStatusBadge status={event.status} />
                    <StatusBadge tone="info" label={`Penugasan · ${currentAssignmentStatus}`} />
                    <span className="text-xs text-muted-foreground">
                      {formatDate(event.startsAt)}
                      {event.location ? ` · ${event.location}` : ''}
                    </span>
                  </span>
                </span>
              }
              actions={
                <>
                  <NavigateMapsButton
                    locationMapUrl={event.locationMapUrl}
                    location={event.location}
                    variant="default"
                    size="default"
                  />
                  {canReport && event.status !== 'Cancelled' ? (
                    <ReportIssueSheet
                      eventId={event.eventId}
                      trigger={
                        <Button variant="outline" className="bg-card">
                          Laporkan kendala
                        </Button>
                      }
                    />
                  ) : null}
                  {canEdit && hasNextEventStatus ? (
                    <OperatorEventStatusDialog
                      event={event}
                      trigger={
                        <Button variant="outline" className="bg-card">
                          Update status
                        </Button>
                      }
                    />
                  ) : null}
                </>
              }
            />

            <div
              role="tablist"
              aria-label="Bagian detail event"
              className="flex gap-1 overflow-x-auto border-b border-border pb-2"
            >
              {TABS.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(item.key);
                    }}
                    className={cn(
                      'shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active
                        ? 'bg-selected text-primary'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {tab === 'detail' ? (
              <>
                <EventStatusStepper status={event.status} />
                <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
                  <Section title="Detail teknis">
                    <dl className="grid grid-cols-1 gap-y-3 text-sm sm:grid-cols-[175px_1fr] sm:gap-x-4">
                      <dt className="text-xs text-muted-foreground sm:text-sm">
                        Tanggal &amp; lokasi
                      </dt>
                      <dd className="flex flex-col items-start gap-2 font-medium sm:font-normal">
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

                      <dt className="text-xs text-muted-foreground sm:text-sm">
                        Persiapan → bongkar
                      </dt>
                      <dd className="font-medium sm:font-normal">
                        {myAllocation
                          ? intervalRange(myAllocation, event.startsAt, event.endsAt)
                          : 'Interval terkait tugas Anda'}
                      </dd>

                      <dt className="text-xs text-muted-foreground sm:text-sm">Rundown teknis</dt>
                      <dd className="font-medium whitespace-pre-line sm:font-normal">
                        {ops.technicalRundown ?? '—'}
                      </dd>

                      <dt className="text-xs text-muted-foreground sm:text-sm">Format musik</dt>
                      <dd className="font-medium sm:font-normal">{ops.musicFormat ?? '—'}</dd>

                      <dt className="text-xs text-muted-foreground sm:text-sm">
                        Kebutuhan sound &amp; tim
                      </dt>
                      <dd className="font-medium sm:font-normal">
                        {[ops.technicalNeeds, teamNames].filter(Boolean).join(' · ') || '—'}
                      </dd>
                    </dl>
                  </Section>

                  <div className="flex flex-col gap-4">
                    <Section title="Status penugasan saya">
                      <AssignmentStatusPills current={currentAssignmentStatus} />
                      {canEdit &&
                      myAllocation &&
                      currentAssignmentStatus !== 'Completed' &&
                      event.status !== 'Cancelled' ? (
                        <div>
                          <AssignmentStatusDialog
                            allocationId={myAllocation.id}
                            currentStatus={currentAssignmentStatus}
                            location={event.location}
                            locationMapUrl={event.locationMapUrl}
                            trigger={
                              <Button variant="outline" size="sm" className="bg-card">
                                Perbarui status penugasan
                              </Button>
                            }
                          />
                        </div>
                      ) : null}
                      <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
                        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <p>
                          Terpisah dari status event. Setiap pembaruan wajib disertai foto bukti.
                          Working dan Completed tersedia setelah event In Progress; Admin Talent
                          &amp; Sound atau Owner dapat mengoreksi.
                        </p>
                      </div>
                      {(assignmentHistory.data?.length ?? 0) > 0 ? (
                        <ol className="flex flex-col gap-1.5 border-t border-border pt-2 text-xs text-muted-foreground">
                          {(assignmentHistory.data ?? []).map((item) => (
                            <li key={item.id}>
                              <span className="font-medium text-foreground">{item.status}</span> ·{' '}
                              {item.changedByName} · {formatDateTime(item.createdAt)}
                              {(item.note ?? item.reason)
                                ? ` · ${item.note ?? item.reason ?? ''}`
                                : ''}
                              {item.photoIds.map((photoId, idx) => (
                                <a
                                  key={photoId}
                                  className="ml-1.5 text-primary underline underline-offset-4"
                                  href={photoUrl(photoId)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Foto {idx + 1}
                                </a>
                              ))}
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </Section>

                    <Section title="Kesiapan tugas Anda">
                      {event.checklist.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Belum ada daftar kesiapan.</p>
                      ) : (
                        <ul className="divide-y divide-border">
                          {event.checklist.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium">{item.label}</p>
                                <p className="text-xs text-muted-foreground">Checklist tugas</p>
                              </div>
                              <StatusBadge
                                tone={item.done ? 'success' : 'warning'}
                                label={item.done ? 'Terpenuhi' : 'Belum terpenuhi'}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </Section>

                    <Section title="Kontak koordinasi">
                      <div className="text-sm">
                        <p className="font-medium">{ops.contactName ?? 'Belum diisi'}</p>
                        <p className="text-xs text-muted-foreground">
                          {ops.contactPhone ?? 'Peran · kontak yang diperlukan'}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Bukan direktori CRM; tanpa profil pelanggan lengkap (Q14 #2).
                      </p>
                    </Section>
                  </div>
                </div>
              </>
            ) : null}

            {tab === 'kontak' ? (
              <Section title="Kontak koordinasi">
                <dl className="grid grid-cols-1 gap-y-3 text-sm sm:grid-cols-[175px_1fr] sm:gap-x-4">
                  <dt className="text-xs text-muted-foreground sm:text-sm">Nama kontak</dt>
                  <dd className="font-medium sm:font-normal">{ops.contactName ?? '—'}</dd>

                  <dt className="text-xs text-muted-foreground sm:text-sm">Nomor telepon</dt>
                  <dd className="font-medium sm:font-normal">{ops.contactPhone ?? '—'}</dd>

                  <dt className="text-xs text-muted-foreground sm:text-sm">Lokasi acara</dt>
                  <dd className="flex flex-col items-start gap-2 font-medium sm:font-normal">
                    <span>{event.location ?? '—'}</span>
                    <NavigateMapsButton
                      locationMapUrl={event.locationMapUrl}
                      location={event.location}
                      size="xs"
                      showSourceHint
                    />
                  </dd>
                </dl>
                <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
                  <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p>Bukan direktori CRM; tanpa profil pelanggan lengkap (Q14 #2).</p>
                </div>
              </Section>
            ) : null}

            {tab === 'catatan' ? <NotesAndIssuesTab event={event} /> : null}
          </>
        );
      }}
    </QueryState>
  );
}
