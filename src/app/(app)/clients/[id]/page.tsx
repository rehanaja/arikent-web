import type { Metadata } from 'next';

import { ClientDetail } from '@/features/clients';
import { ClientInquiries } from '@/features/inquiries';

export const metadata: Metadata = { title: 'Detail klien' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClientDetail id={id} related={<ClientInquiries clientId={id} />} />;
}
