import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type EventSummary = ApiSchema<'EventSummaryDto'>;
export type EventDetail = ApiSchema<'EventDetailDto'>;
export type EventStatus = EventSummary['status'];
export type FlowStatus = ApiSchema<'ChangeEventStatusDto'>['status'];
export type Issue = ApiSchema<'IssueDto'>;
export type AssignmentStatus = ApiSchema<'CorrectAssignmentDto'>['status'];

export const FLOW_STATUSES: FlowStatus[] = [
  'Scheduled',
  'Preparing',
  'Ready',
  'In Progress',
  'Completed',
];
export const EVENT_STATUSES: EventStatus[] = [...FLOW_STATUSES, 'Issue Reported', 'Cancelled'];
export const ASSIGNMENT_STATUSES: AssignmentStatus[] = [
  'Assigned',
  'On the Way',
  'On Site',
  'Working',
  'Completed',
];

export const eventKeys = createQueryKeys('events');
export const issueKeys = createQueryKeys('issues');
export const readinessKeys = createQueryKeys('readiness-template');

export const eventListQuery = (params: {
  page: number;
  limit: number;
  search?: string;
  status?: EventStatus;
  from?: string;
  to?: string;
}) =>
  queryOptions({
    queryKey: eventKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/events', { params: { query: params }, signal })),
  });

const path = (eventId: string) => ({ params: { path: { eventId } } });

export const eventQuery = (eventId: string) =>
  queryOptions({
    queryKey: eventKeys.detail(eventId),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/events/{eventId}', { ...path(eventId), signal })),
  });
export const eventHistoryQuery = (eventId: string) =>
  queryOptions({
    queryKey: [...eventKeys.detail(eventId), 'history'],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/events/{eventId}/history', { ...path(eventId), signal })),
  });
export const eventNotesQuery = (eventId: string) =>
  queryOptions({
    queryKey: [...eventKeys.detail(eventId), 'notes'],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/events/{eventId}/notes', { ...path(eventId), signal })),
  });
export const assignmentHistoryQuery = (allocationId: string) =>
  queryOptions({
    queryKey: [...eventKeys.all, 'assignment', allocationId],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/assignments/{allocationId}/history', {
          params: { path: { allocationId } },
          signal,
        }),
      ),
  });
export const issueListQuery = (params: {
  page: number;
  limit: number;
  open?: 'true' | 'false';
  eventId?: string;
}) =>
  queryOptions({
    queryKey: issueKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/issues', { params: { query: params }, signal })),
  });
export const readinessTemplateQuery = queryOptions({
  queryKey: readinessKeys.all,
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settings/readiness-template', { signal })),
});

export const updateOperations = (eventId: string, body: ApiSchema<'UpdateOperationsDto'>) =>
  unwrap(api.PATCH('/api/v1/events/{eventId}/operations', { ...path(eventId), body }));
export const changeStatus = (eventId: string, body: ApiSchema<'ChangeEventStatusDto'>) =>
  unwrap(api.POST('/api/v1/events/{eventId}/status', { ...path(eventId), body }));
export const correctStatus = (eventId: string, body: ApiSchema<'CorrectEventStatusDto'>) =>
  unwrap(api.POST('/api/v1/events/{eventId}/status-corrections', { ...path(eventId), body }));
export const setChecklistItem = (eventId: string, itemId: string, done: boolean) =>
  unwrap(
    api.PATCH('/api/v1/events/{eventId}/checklist/{itemId}', {
      params: { path: { eventId, itemId } },
      body: { done },
    }),
  );
export const addNote = (eventId: string, body: ApiSchema<'CreateNoteDto'>) =>
  unwrap(api.POST('/api/v1/events/{eventId}/notes', { ...path(eventId), body }));
export const resolveIssue = (id: string, body: ApiSchema<'ResolveIssueDto'>) =>
  unwrap(api.POST('/api/v1/issues/{id}/resolve', { params: { path: { id } }, body }));
export const saveReadinessTemplate = (items: string[]) =>
  unwrap(api.PUT('/api/v1/settings/readiness-template', { body: { items } }));
export const correctAssignment = (allocationId: string, body: ApiSchema<'CorrectAssignmentDto'>) =>
  unwrap(
    api.POST('/api/v1/assignments/{allocationId}/status-corrections', {
      params: { path: { allocationId } },
      body,
    }),
  );

/** Kirim multipart; berkas yang kosong tidak disertakan. */
const toForm = (body: Record<string, string | File | undefined>) => () => {
  const form = new FormData();
  for (const [name, value] of Object.entries(body)) if (value) form.append(name, value);
  return form;
};

export const reportIssue = (
  eventId: string,
  body: { title: string; description: string; attachment?: File },
) =>
  unwrap(
    api.POST('/api/v1/events/{eventId}/issues', {
      ...path(eventId),
      // Tipe OpenAPI menulis berkas sebagai string; yang dikirim adalah FormData dari `body`.
      body: body as unknown as { title: string; description: string; attachment?: string },
      bodySerializer: toForm(body),
    }),
  );
export const advanceAssignment = (
  allocationId: string,
  body: { status: AssignmentStatus; note?: string; photo: File },
) =>
  unwrap(
    api.POST('/api/v1/assignments/{allocationId}/status', {
      params: { path: { allocationId } },
      body: body as unknown as { status: string; photo: string },
      bodySerializer: toForm(body),
    }),
  );

export const attachmentUrl = (issueId: string) =>
  `/api/v1/issues/${encodeURIComponent(issueId)}/attachment`;
export const photoUrl = (photoId: string) =>
  `/api/v1/assignments/photos/${encodeURIComponent(photoId)}`;
