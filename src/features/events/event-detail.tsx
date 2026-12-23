'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { ChoiceRow } from '@/components/common/choice-row';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { Checkbox } from '@/components/ui/checkbox';
import { useCan, useCapability, useIsOwnScope } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import {
  changeStatus,
  correctStatus,
  type EventDetail as Detail,
  eventKeys,
  eventQuery,
  FLOW_STATUSES,
  type FlowStatus,
  setChecklistItem,
} from './api';
import { EventStatusBadge } from './event-status';
import { HistorySection, IssueSection, NoteSection } from './log-sections';
import { OperationsSection } from './operations-section';
import { OperatorEventDetail } from './operator-event-detail';
import { TeamSection } from './team-section';

const invalidate = [eventKeys.all, ['bookings'], activityHistoryKeys.all];

function Actions({ data }: { data: Detail }) {
  const canEdit = useCan('event_operations', 'E');
  const hasCorrectStatus = useCapability('event_operations:correct_status');
  const canCorrect = canEdit && hasCorrectStatus;
  const next = FLOW_STATUSES.find((status) => status === data.nextStatus);

  return (
    <>
      <EventStatusBadge status={data.status} />
      {canEdit && next ? (
        <FormDialog
          trigger={<ActionButton variant="default">Tandai {next}</ActionButton>}
          title={`Ubah status menjadi ${next}`}
          fields={[{ name: 'note', label: 'Catatan', kind: 'textarea', max: 300 }]}
          submitLabel="Ubah status"
          invalidate={invalidate}
          onSubmit={(values) => {
            const note = values.maybe('note');
            return changeStatus(data.eventId, { status: next, ...(note ? { note } : {}) });
          }}
        />
      ) : null}
      {canCorrect && data.status !== 'Cancelled' ? (
        <FormDialog
          trigger={<ActionButton>Koreksi status</ActionButton>}
          title="Koreksi status"
          description="Hanya bisa mengembalikan ke tahap sebelumnya."
          fields={[
            {
              name: 'status',
              label: 'Status',
              kind: 'select',
              required: true,
              options: FLOW_STATUSES.map((value) => ({ value, label: value })),
            },
            { name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 },
          ]}
          submitLabel="Simpan koreksi"
          invalidate={invalidate}
          onSubmit={(values) =>
            correctStatus(data.eventId, {
              status: values.text('status') as FlowStatus,
              reason: values.text('reason'),
            })
          }
        />
      ) : null}
    </>
  );
}

function Readiness({ data }: { data: Detail }) {
  const queryClient = useQueryClient();
  const isOwnScope = useIsOwnScope();
  const canEdit = useCan('event_operations', 'E') && !isOwnScope;
  const toggle = useMutation({
    mutationFn: ({ itemId, done }: { itemId: string; done: boolean }) =>
      setChecklistItem(data.eventId, itemId, done),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: eventKeys.all }),
  });
  const locked = !canEdit || data.status === 'Cancelled' || data.status === 'Completed';

  return (
    <Section title="Kesiapan">
      <ul className="flex flex-col gap-1 text-sm">
        {data.requirements.map((item) => (
          <li key={item.key} className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={item.met ? 'success' : 'neutral'}
              label={item.met ? 'Terpenuhi' : 'Belum'}
            />
            <span>
              {item.label}
              {item.detail ? ` — ${item.detail}` : ''}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col">
        {data.checklist.map((item) => (
          <ChoiceRow key={item.id}>
            <Checkbox
              checked={item.done}
              disabled={locked || toggle.isPending}
              onCheckedChange={(checked) => {
                toggle.mutate({ itemId: item.id, done: checked === true });
              }}
            />
            <span>
              {item.label}
              {item.doneByName ? (
                <span className="text-muted-foreground">
                  {' '}
                  · {item.doneByName}, {formatDateTime(item.doneAt)}
                </span>
              ) : null}
            </span>
          </ChoiceRow>
        ))}
      </div>
    </Section>
  );
}

/** `related`: bagian dari fitur lain (vendor, pesan WhatsApp), dipasang oleh halaman. */
export function EventDetail({
  id,
  related,
}: {
  id: string;
  related?: (event: Detail) => ReactNode;
}) {
  const isOwnScope = useIsOwnScope();
  const detail = useQuery({ ...eventQuery(id), enabled: !isOwnScope });
  const canSeeBooking = useCan('booking', 'V');

  if (isOwnScope) {
    return (
      <RequirePermission module="event_operations">
        <OperatorEventDetail id={id} />
      </RequirePermission>
    );
  }

  return (
    <RequirePermission module="event_operations">
      <QueryState query={detail}>
        {(data) => (
          <>
            <PageHeader
              title={data.title}
              description={
                <>
                  {formatDateTime(data.startsAt)} – {formatDateTime(data.endsAt)} WIB ·{' '}
                  {data.location ?? 'lokasi belum diisi'} ·{' '}
                  {canSeeBooking ? (
                    <TextLink href={`/bookings/${data.bookingId}`}>{data.bookingCode}</TextLink>
                  ) : (
                    data.bookingCode
                  )}
                </>
              }
              actions={
                <>
                  <NavigateMapsButton
                    locationMapUrl={data.locationMapUrl}
                    location={data.location}
                    size="default"
                  />
                  <Actions data={data} />
                </>
              }
            />
            <AttributionBar
              createdBy={data.createdBy}
              createdAt={data.createdAt}
              updatedBy={data.updatedBy}
              updatedAt={data.updatedAt}
            />
            <Readiness data={data} />
            <OperationsSection event={data} />
            <TeamSection event={data} />
            {related?.(data)}
            <IssueSection event={data} />
            <NoteSection eventId={data.eventId} />
            <HistorySection eventId={data.eventId} />
            <ActivityHistorySection objectType="event" objectId={data.eventId} />
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
