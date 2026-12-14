import type { Metadata } from 'next';

import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';

export const metadata: Metadata = { title: 'Beranda' };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Beranda" description="Ringkasan operasional Arikent." />
      <EmptyState
        title="Belum ada ringkasan"
        description="Data akan tampil di sini setelah modul booking dan finance tersedia."
      />
    </>
  );
}
