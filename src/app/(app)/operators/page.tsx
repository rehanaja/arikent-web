import type { Metadata } from 'next';

import { ResourcePage } from '@/features/resources';

export const metadata: Metadata = { title: 'Operators' };

export default function Page() {
  return <ResourcePage type="operator" title="Operators" />;
}
