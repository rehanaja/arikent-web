'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import {
  addNote,
  type EventDetail,
  eventHistoryQuery,
  eventKeys,
  eventNotesQuery,
  issueKeys,
  issueListQuery,
  reportIssue,
} from './api';
import { IssueList } from './issue-list';

export function IssueSection({ event }: { event: EventDetail }) {
  const canReport = useCan('event_operations', 'C');
  const list = useQuery(issueListQuery({ page: 1, limit: 100, eventId: event.eventId }));
  return (
    <Section
      title="Kendala"
      actions={
        canReport && event.status !== 'Cancelled' ? (
          <FormDialog
            trigger={<ActionButton>Laporkan kendala</ActionButton>}
            title="Laporkan kendala"
            fields={[
              { name: 'title', label: 'Judul', kind: 'text', required: true, max: 150 },
              { name: 'description', label: 'Uraian', kind: 'textarea', required: true, max: 2000 },
              {
                name: 'attachment',
                label: 'Lampiran (opsional)',
                kind: 'file',
                accept: 'image/jpeg,image/png,image/webp,application/pdf',
              },
            ]}
            submitLabel="Laporkan"
            invalidate={[issueKeys.all, eventKeys.all]}
            onSubmit={(values) =>
              reportIssue(event.eventId, {
                title: values.text('title'),
                description: values.text('description'),
                ...(values.hasFile('attachment') ? { attachment: values.file('attachment') } : {}),
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>{(page) => <IssueList issues={page.items} />}</QueryState>
    </Section>
  );
}

export function NoteSection({ eventId }: { eventId: string }) {
  const canCreate = useCan('event_operations', 'C');
  const notes = useQuery(eventNotesQuery(eventId));
  const form = (correctsId?: string) => (
    <FormDialog
      trigger={<ActionButton>{correctsId ? 'Koreksi' : 'Tambah catatan'}</ActionButton>}
      title={correctsId ? 'Koreksi catatan' : 'Tambah catatan'}
      description="Catatan lama tetap tersimpan."
      fields={[{ name: 'body', label: 'Catatan', kind: 'textarea', required: true, max: 2000 }]}
      submitLabel="Simpan"
      invalidate={[eventKeys.all]}
      onSubmit={(values) =>
        addNote(eventId, { body: values.text('body'), ...(correctsId ? { correctsId } : {}) })
      }
    />
  );

  return (
    <Section title="Catatan" actions={canCreate ? form() : null}>
      <QueryState query={notes}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada catatan.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {items.map((note) => (
                <li key={note.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="break-words whitespace-pre-line">{note.body}</p>
                    <p className="text-muted-foreground">
                      {note.createdByName} · {formatDateTime(note.createdAt)}
                      {note.correctsId ? ' · koreksi' : ''}
                    </p>
                  </div>
                  {canCreate ? form(note.id) : null}
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
    </Section>
  );
}

export function HistorySection({ eventId }: { eventId: string }) {
  const history = useQuery(eventHistoryQuery(eventId));
  return (
    <Section title="Riwayat status">
      <QueryState query={history}>
        {(items) =>
          items.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada perubahan status.</p>
          ) : (
            <ol className="flex flex-col gap-2 text-sm">
              {items.map((item) => (
                <li key={item.id}>
                  <span className="font-medium">
                    {item.fromStatus} → {item.status}
                  </span>{' '}
                  · {item.changedByName} · {formatDateTime(item.createdAt)}
                  {(item.reason ?? item.note) ? (
                    <span className="block text-muted-foreground">{item.reason ?? item.note}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          )
        }
      </QueryState>
    </Section>
  );
}
