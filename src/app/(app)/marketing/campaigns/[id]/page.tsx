import type { Metadata } from 'next';

import { CampaignDetail } from '@/features/marketing';

export const metadata: Metadata = { title: 'Detail campaign' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CampaignDetail id={id} />;
}
