'use client';

import { useQuery } from '@tanstack/react-query';

import { Details } from '@/components/common/details';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { api, type ApiSchema, unwrap } from '@/lib/api';
import { useCan } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';

type Dashboard = ApiSchema<'DashboardDto'>;

const dashboardQuery = {
  queryKey: ['dashboard'] as const,
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    unwrap(api.GET('/api/v1/dashboard', { signal })),
};

/** Angka yang tidak boleh dilihat tidak dikirim server, jadi tidak ditampilkan. */
function summary(data: Dashboard): [string, string | number][] {
  const items: [string, string | number | undefined][] = [
    ['Notifikasi belum dibaca', data.unreadNotifications],
    ['Booking terkonfirmasi', data.confirmedBookings],
    ['Kendala terbuka', data.openIssues],
    ['Hold aktif', data.activeHolds],
    [
      'Invoice belum lunas',
      data.outstandingInvoices &&
        `${String(data.outstandingInvoices.count)} · ${formatRupiah(data.outstandingInvoices.amount)}`,
    ],
    [
      'Biaya acara bulan ini',
      data.eventCostThisMonth === undefined ? undefined : formatRupiah(data.eventCostThisMonth),
    ],
    ['Pemasukan bulan ini', data.finance && formatRupiah(data.finance.grossIncome)],
    ['Bersih bulan ini', data.finance && formatRupiah(data.finance.net)],
    ['Campaign aktif', data.marketing?.activeCampaigns],
    ['Konten 7 hari ke depan', data.marketing?.contentsThisWeek],
  ];
  return items.filter((item): item is [string, string | number] => item[1] !== undefined);
}

function Counts({ title, rows }: { title: string; rows: ApiSchema<'StatusCountDto'>[] }) {
  return (
    <Section title={title}>
      <ListTable
        label={title}
        rows={rows}
        rowKey={(row) => row.status}
        empty="Tidak ada."
        columns={[
          { header: 'Status', cell: (row) => row.status },
          { header: 'Jumlah', cell: (row) => row.count, align: 'right' },
        ]}
      />
    </Section>
  );
}

export function DashboardPage() {
  const dashboard = useQuery(dashboardQuery);
  const canSeeEvents = useCan('event_operations', 'V');

  return (
    <>
      <PageHeader title="Beranda" description="Ringkasan operasional Arikent." />
      <QueryState query={dashboard}>
        {(data) => (
          <>
            <Section title="Ringkasan">
              <Details items={summary(data)} />
            </Section>
            {data.upcomingEvents ? (
              <Section title="Acara mendatang">
                <ListTable
                  label="Acara mendatang"
                  rows={data.upcomingEvents}
                  rowKey={(row) => row.id}
                  empty="Belum ada acara terjadwal."
                  columns={[
                    {
                      header: 'Acara',
                      cell: (row) =>
                        canSeeEvents ? (
                          <TextLink href={`/events/${row.id}`}>{row.title}</TextLink>
                        ) : (
                          row.title
                        ),
                    },
                    { header: 'Mulai', cell: (row) => formatDateTime(row.startsAt) },
                    { header: 'Lokasi', cell: (row) => row.location ?? '—' },
                    { header: 'Status', cell: (row) => row.status },
                  ]}
                />
              </Section>
            ) : null}
            <div className="grid items-start gap-3 lg:grid-cols-2">
              {data.inquiries ? <Counts title="Inquiry" rows={data.inquiries} /> : null}
              {data.paymentsNeedingAction ? (
                <Counts title="Pembayaran perlu tindakan" rows={data.paymentsNeedingAction} />
              ) : null}
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}
