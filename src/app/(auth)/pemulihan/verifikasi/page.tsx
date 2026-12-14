import type { Metadata } from 'next';

import { VerifyRecoveryEmail } from '@/features/auth';

export const metadata: Metadata = { title: 'Verifikasi email' };

export default function VerifyRecoveryPage() {
  return <VerifyRecoveryEmail />;
}
