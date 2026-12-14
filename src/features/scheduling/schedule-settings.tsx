'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import {
  type DurationConfig,
  durationConfigsQuery,
  holdDurationQuery,
  saveDurationConfig,
  saveHoldDuration,
  scheduleSettingKeys,
} from './api';
import { RESOURCE_LABELS } from './allocation-table';

const SEGMENTS: Record<DurationConfig['segmentKind'], string> = {
  perjalanan: 'Perjalanan',
  persiapan: 'Persiapan',
  bongkar: 'Bongkar',
  buffer: 'Buffer',
};

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

function HoldDuration({ canEdit }: { canEdit: boolean }) {
  const query = useQuery(holdDurationQuery);
  return (
    <QueryState query={query}>
      {({ hours }) => (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>
            Masa berlaku hold:{' '}
            {hours === null ? 'belum diatur (hold ditolak)' : `${String(hours)} jam`}
          </span>
          {canEdit ? (
            <FormDialog
              trigger={<ActionButton>Atur masa hold</ActionButton>}
              title="Masa berlaku hold"
              fields={[{ name: 'hours', label: 'Jam', kind: 'integer', required: true, min: 1 }]}
              initial={{ hours: hours ?? '' }}
              submitLabel="Simpan"
              invalidate={[scheduleSettingKeys.all]}
              onSubmit={(values) => saveHoldDuration(values.number('hours'))}
            />
          ) : null}
        </div>
      )}
    </QueryState>
  );
}

export function ScheduleSettings() {
  const canView = useCan('settings', 'V');
  const canEdit = useCan('settings', 'E');
  const durations = useQuery(durationConfigsQuery);

  return (
    <Section
      title="Durasi bawaan"
      description="Dipakai saat mengalokasikan resource ke acara."
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Atur durasi</ActionButton>}
            title="Atur durasi bawaan"
            fields={[
              {
                name: 'resourceType',
                label: 'Jenis resource',
                kind: 'select',
                required: true,
                options: toOptions(RESOURCE_LABELS),
              },
              {
                name: 'segmentKind',
                label: 'Segmen',
                kind: 'select',
                required: true,
                options: toOptions(SEGMENTS),
              },
              {
                name: 'durationMinutes',
                label: 'Durasi (menit)',
                kind: 'integer',
                description: 'Kosongkan untuk menghapus nilai bawaan.',
              },
            ]}
            submitLabel="Simpan"
            invalidate={[scheduleSettingKeys.all]}
            onSubmit={(values) =>
              saveDurationConfig({
                resourceType: values.text('resourceType') as DurationConfig['resourceType'],
                segmentKind: values.text('segmentKind') as DurationConfig['segmentKind'],
                durationMinutes: values.optionalNumber('durationMinutes'),
              })
            }
          />
        ) : null
      }
    >
      {canView ? <HoldDuration canEdit={canEdit} /> : null}
      <QueryState query={durations}>
        {(items) => (
          <ListTable
            label="Durasi bawaan"
            rows={items}
            rowKey={(row) => `${row.resourceType}-${row.segmentKind}`}
            empty="Belum ada durasi bawaan."
            columns={[
              { header: 'Resource', cell: (row) => RESOURCE_LABELS[row.resourceType] },
              { header: 'Segmen', cell: (row) => SEGMENTS[row.segmentKind] },
              {
                header: 'Menit',
                cell: (row) => row.durationMinutes ?? 'Belum diketahui',
                align: 'right',
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}
