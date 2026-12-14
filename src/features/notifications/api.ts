import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Notification = ApiSchema<'NotificationDto'>;
export const notificationKeys = createQueryKeys('notifications');

export const notificationListQuery = (params: { page: number; limit: number; unread?: boolean }) =>
  queryOptions({
    queryKey: notificationKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/notifications', { params: { query: params }, signal })),
  });

export const unreadCountQuery = queryOptions({
  queryKey: notificationKeys.detail('unread-count'),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/notifications/unread-count', { signal })),
  refetchInterval: 60_000,
  // Lonceng tidak perlu toast bila gagal; halaman notifikasi menampilkan errornya.
  meta: { errorToast: false },
});

export const markRead = (id: string) =>
  unwrap(api.POST('/api/v1/notifications/{id}/read', { params: { path: { id } } }));
export const markAllRead = () => unwrap(api.POST('/api/v1/notifications/read-all'));
