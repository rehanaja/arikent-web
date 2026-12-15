'use client';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { TextLink } from '@/components/common/text-link';
import { useCan, useSession } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import {
  attachmentUrl,
  eventKeys,
  FLOW_STATUSES,
  type FlowStatus,
  type Issue,
  issueKeys,
  resolveIssue,
} from './api';

export function IssueList({ issues, showEvent }: { issues: Issue[]; showEvent?: boolean }) {
  const { user } = useSession();
  const canResolve = useCan('event_operations', 'E') && user.role !== 'operator';
  if (issues.length === 0) {
    return <p className="text-sm text-muted-foreground">Tidak ada kendala.</p>;
  }
  return (
    <ul className="flex flex-col divide-y">
      {issues.map((issue) => (
        <li
          key={issue.id}
          className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
        >
          <div className="min-w-0">
            <p className="font-medium break-words">{issue.title}</p>
            {showEvent ? (
              <p>
                <TextLink href={`/events/${issue.eventId}`}>{issue.eventTitle}</TextLink>
              </p>
            ) : null}
            <p className="break-words whitespace-pre-line">{issue.description}</p>
            <p className="text-muted-foreground">
              {issue.reportedByName} · {formatDateTime(issue.createdAt)}
            </p>
            {issue.resolvedAt ? (
              <p className="text-muted-foreground">
                Selesai oleh {issue.resolvedByName}: {issue.resolution}
              </p>
            ) : null}
            {issue.hasAttachment ? (
              <a
                className="underline underline-offset-4"
                href={attachmentUrl(issue.id)}
                target="_blank"
                rel="noreferrer"
              >
                Lihat lampiran
              </a>
            ) : null}
          </div>
          {canResolve && !issue.resolvedAt ? (
            <FormDialog
              trigger={
                <ActionButton aria-label={`Selesaikan ${issue.title}`}>Selesaikan</ActionButton>
              }
              title="Selesaikan kendala"
              fields={[
                {
                  name: 'returnTo',
                  label: 'Kembalikan status ke',
                  kind: 'select',
                  required: true,
                  options: FLOW_STATUSES.map((value) => ({ value, label: value })),
                  description: `Paling jauh ${issue.statusBefore}.`,
                },
                {
                  name: 'resolution',
                  label: 'Penyelesaian',
                  kind: 'textarea',
                  required: true,
                  max: 1000,
                },
              ]}
              submitLabel="Selesaikan"
              invalidate={[issueKeys.all, eventKeys.all]}
              onSubmit={(values) =>
                resolveIssue(issue.id, {
                  returnTo: values.text('returnTo') as FlowStatus,
                  resolution: values.text('resolution'),
                })
              }
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
