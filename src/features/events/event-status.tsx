import { StatusBadge } from '@/components/common/status-badge';

import type { EventStatus } from './api';

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const tone =
    status === 'Ready'
      ? 'success'
      : status === 'Cancelled' || status === 'Issue Reported'
        ? 'error'
        : status === 'Preparing' || status === 'In Progress'
          ? 'info'
          : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}
