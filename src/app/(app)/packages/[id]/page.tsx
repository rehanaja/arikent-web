import type { Metadata } from 'next';

import { PackageDetail } from '@/features/packages';

export const metadata: Metadata = { title: 'Detail paket' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PackageDetail id={id} />;
}
