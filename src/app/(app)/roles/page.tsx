import type { Metadata } from 'next';

import { RolesPage } from '@/features/roles';

export const metadata: Metadata = { title: 'Role & Permission' };

export default function Page() {
  return <RolesPage />;
}
