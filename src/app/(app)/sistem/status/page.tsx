import type { Metadata } from 'next';

import { SystemStatus } from '@/features/system-status';

export const metadata: Metadata = { title: 'Status Sistem' };

export default function SystemStatusPage() {
  return <SystemStatus />;
}
