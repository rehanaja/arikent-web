import type { Metadata } from 'next';

import { AccountPage } from '@/features/account';

export const metadata: Metadata = { title: 'Akun Saya' };

export default function Page() {
  return <AccountPage />;
}
