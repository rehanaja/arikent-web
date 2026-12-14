import { StatusBadge } from '@/components/common/status-badge';

import type { InquiryStatus } from './api';

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  const tone = status === 'Dikonversi' ? 'success' : status === 'Ditutup' ? 'error' : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}
