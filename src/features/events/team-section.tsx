'use client';

import { useQuery } from '@tanstack/react-query';

import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { resourceLookup, type ResourceType } from '@/features/resources';
import {
  allocationListQuery,
  AllocationTable,
  createAllocation,
  RESOURCE_LABELS,
} from '@/features/scheduling';
import { useCan, useCapability, useIsOwnScope } from '@/lib/auth';
import { isForbiddenError } from '@/lib/query/retry';
import { formatDateTime } from '@/lib/format';

import {
  advanceAssignment,
  ASSIGNMENT_STATUSES,
  assignmentHistoryQuery,
  type AssignmentStatus,
  correctAssignment,
  type EventDetail,
  eventKeys,
  photoUrl,
} from './api';

const SEGMENTS = [
  ['perjalanan', 'Perjalanan'],
  ['persiapan', 'Persiapan'],
  ['bongkar', 'Bongkar'],
  ['buffer', 'Buffer'],
] as const;

function allocationFields(type: ResourceType, canOverrideConflict: boolean): FieldSpec[] {
  return [
    {
      name: 'resourceId',
      label: RESOURCE_LABELS[type],
      kind: 'lookup',
      required: true,
      source: resourceLookup(type),
    },
    ...SEGMENTS.map(([name, label]): FieldSpec => ({
      name,
      label: `${label} (menit)`,
      kind: 'integer',
      description: 'Kosong: durasi bawaan. 0: tidak ada.',
    })),
    // Aturan Q05 / UX-06: bentrok jadwal operator tidak boleh di-override, termasuk oleh Owner.
    ...(canOverrideConflict && type !== 'operator'
      ? ([
          {
            name: 'overrideReason',
            label: 'Alasan override bentrok',
            kind: 'textarea',
            max: 300,
            description: 'Isi hanya bila sengaja menabrak jadwal lain.',
          },
        ] as const)
      : []),
  ];
}

function allocationBody(type: ResourceType, values: FormValues) {
  const durations = Object.fromEntries(
    SEGMENTS.flatMap(([name]) => {
      const minutes = values.maybeNumber(name);
      return minutes === undefined ? [] : [[name, minutes]];
    }),
  );
  const reason = type === 'operator' ? undefined : values.maybe('overrideReason');
  return {
    resourceType: type,
    resourceId: values.text('resourceId'),
    ...(Object.keys(durations).length > 0 ? { durations } : {}),
    ...(reason ? { override: { reason } } : {}),
  };
}

function Assignment({
  allocationId,
  name,
  status,
}: {
  allocationId: string;
  name: string;
  status: string | null;
}) {
  // Operator hanya boleh membaca riwayat miliknya; 403 untuk rekan jangan menutup halaman.
  const history = useQuery({ ...assignmentHistoryQuery(allocationId), throwOnError: false });
  const canEdit = useCan('event_operations', 'E');
  const isOwnScope = useIsOwnScope();
  const invalidate = [eventKeys.all];

  if (isForbiddenError(history.error)) {
    return (
      <p className="rounded-lg border p-3 text-sm font-medium">
        {name}: {status ?? 'Assigned'}
      </p>
    );
  }

  return (
    <QueryState query={history}>
      {(items) => {
        const current = items.at(-1)?.status ?? 'Assigned';
        const next = ASSIGNMENT_STATUSES[ASSIGNMENT_STATUSES.indexOf(current) + 1];
        return (
          <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                {name}: {current}
              </span>
              <span className="flex flex-wrap gap-2">
                {canEdit && isOwnScope && next ? (
                  <FormDialog
                    trigger={<ActionButton variant="default">Tandai {next}</ActionButton>}
                    title={`Ubah status menjadi ${next}`}
                    fields={[
                      {
                        name: 'photo',
                        label: 'Foto bukti',
                        kind: 'file',
                        accept: 'image/jpeg,image/png,image/webp',
                        required: true,
                      },
                      { name: 'note', label: 'Catatan', kind: 'textarea', max: 300 },
                    ]}
                    submitLabel="Kirim"
                    invalidate={invalidate}
                    onSubmit={(values) => {
                      const note = values.maybe('note');
                      return advanceAssignment(allocationId, {
                        status: next,
                        photo: values.file('photo'),
                        ...(note ? { note } : {}),
                      });
                    }}
                  />
                ) : null}
                {canEdit && !isOwnScope ? (
                  <FormDialog
                    trigger={
                      <ActionButton aria-label={`Koreksi status ${name}`}>Koreksi</ActionButton>
                    }
                    title="Koreksi status penugasan"
                    fields={[
                      {
                        name: 'status',
                        label: 'Status',
                        kind: 'select',
                        required: true,
                        options: ASSIGNMENT_STATUSES.map((value) => ({ value, label: value })),
                      },
                      {
                        name: 'reason',
                        label: 'Alasan',
                        kind: 'textarea',
                        required: true,
                        max: 300,
                      },
                    ]}
                    submitLabel="Simpan koreksi"
                    invalidate={invalidate}
                    onSubmit={(values) =>
                      correctAssignment(allocationId, {
                        status: values.text('status') as AssignmentStatus,
                        reason: values.text('reason'),
                      })
                    }
                  />
                ) : null}
              </span>
            </div>
            {items.length > 0 ? (
              <ol className="flex flex-col gap-1 text-muted-foreground">
                {items.map((item) => (
                  <li key={item.id}>
                    {item.status} · {item.changedByName} · {formatDateTime(item.createdAt)}
                    {(item.note ?? item.reason) ? ` · ${item.note ?? item.reason ?? ''}` : ''}
                    {item.photoIds.map((photo, index) => (
                      <a
                        key={photo}
                        className="ml-2 underline underline-offset-4"
                        href={photoUrl(photo)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Foto {index + 1}
                      </a>
                    ))}
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        );
      }}
    </QueryState>
  );
}

function Allocations({ event }: { event: EventDetail }) {
  const list = useQuery(allocationListQuery({ bookingId: event.bookingId, limit: 100 }));
  return (
    <QueryState query={list}>
      {(page) => (
        <AllocationTable
          rows={page.items.filter((item) => item.event.bookingEventId === event.eventId)}
          showEvent={false}
        />
      )}
    </QueryState>
  );
}

export function TeamSection({ event }: { event: EventDetail }) {
  const canSeeSchedule = useCan('scheduling', 'V');
  const canAllocate = useCan('scheduling', 'C');
  const canOverrideConflict = useCapability('scheduling:override_conflict');
  const canSeeTalentCrew = useCan('talent_crew', 'V');
  const canSeeAssets = useCan('sound_assets', 'V');
  const canSeeOperators = useCan('operators', 'V');
  const open = event.status !== 'Cancelled' && event.status !== 'Completed';
  const operators = event.team.filter((item) => item.resourceType === 'operator');
  const allowedResourceTypes = (Object.keys(RESOURCE_LABELS) as ResourceType[]).filter((type) => {
    if (type === 'talent' || type === 'crew') return canSeeTalentCrew;
    if (type === 'asset') return canSeeAssets;
    return canSeeOperators;
  });

  return (
    <Section
      title="Tim dan aset"
      actions={
        canAllocate && open
          ? allowedResourceTypes.map((type) => (
              <FormDialog
                key={type}
                trigger={<ActionButton>Tambah {RESOURCE_LABELS[type]}</ActionButton>}
                title={`Alokasikan ${RESOURCE_LABELS[type]}`}
                description={
                  type === 'operator'
                    ? 'Bentrok jadwal operator tidak dapat di-override.'
                    : undefined
                }
                fields={allocationFields(type, canOverrideConflict)}
                submitLabel="Alokasikan"
                invalidate={[eventKeys.all, ['allocations']]}
                onSubmit={(values) =>
                  createAllocation(event.bookingId, event.eventId, allocationBody(type, values))
                }
              />
            ))
          : null
      }
    >
      {canSeeSchedule ? (
        <Allocations event={event} />
      ) : (
        <ul className="text-sm">
          {event.team.map((item) => (
            <li key={item.allocationId}>
              {item.resourceName} ({item.resourceType})
            </li>
          ))}
        </ul>
      )}
      {operators.map((item) => (
        <Assignment
          key={item.allocationId}
          allocationId={item.allocationId}
          name={item.resourceName}
          status={item.assignmentStatus}
        />
      ))}
    </Section>
  );
}
