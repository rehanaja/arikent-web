import type { Metadata } from 'next';

import { Recovery } from '@/features/auth';

export const metadata: Metadata = { title: 'Pemulihan akun' };

export default function RecoveryPage() {
  return <Recovery />;
}
