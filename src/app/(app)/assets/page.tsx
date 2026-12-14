import type { Metadata } from 'next';

import { ResourcePage } from '@/features/resources';

export const metadata: Metadata = { title: 'Sound System & Assets' };

export default function Page() {
  return <ResourcePage type="asset" title="Sound System & Assets" />;
}
