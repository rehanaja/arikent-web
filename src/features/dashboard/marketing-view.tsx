'use client';

import { useQuery } from '@tanstack/react-query';
import { FileTextIcon, MegaphoneIcon, PackageIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import type { StatusTone } from '@/components/common/status-badge';
import { buttonVariants } from '@/components/ui/button';
import {
  activityListQuery,
  calendarQuery,
  campaignListQuery,
  ideaListQuery,
  type PlanStatus,
} from '@/features/marketing/api';
import { packageListQuery } from '@/features/packages/api';
import type { ApiSchema } from '@/lib/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatDate, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

import { ListCard, ListItem, StatCard } from './parts';

type Dashboard = ApiSchema<'DashboardDto'>;

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

/** Tujuh hari pekan berjalan (Senin–Minggu) dalam format ISO tanggal lokal `YYYY-MM-DD`. */
function currentWeekDays(reference = new Date()): { iso: string; label: string }[] {
  const local = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const offsetToMonday = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - offsetToMonday);
  return DAY_LABELS.map((label, index) => {
    const day = new Date(local);
    day.setDate(local.getDate() + index);
    const iso = `${String(day.getFullYear())}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    return { iso, label };
  });
}

function statusTone(status: PlanStatus): StatusTone {
  if (status === 'Active' || status === 'Completed') return 'success';
  if (status === 'Scheduled') return 'info';
  if (status === 'Paused') return 'warning';
  return 'neutral';
}

/** Aksi cepat header Admin Marketing (Figma 75:2424). */
export function MarketingActions() {
  const canCreate = useCan('marketing', 'C');
  if (!canCreate) return null;
  return (
    <>
      <Link href="/marketing" className={buttonVariants({ variant: 'outline' })}>
        Buat campaign
      </Link>
      <Link href="/marketing?bagian=kalender" className={buttonVariants()}>
        Jadwalkan konten
      </Link>
    </>
  );
}

/**
 * Beranda khusus role Admin Marketing (Figma Desktop 75:2424 & Mobile 126:1623):
 * 4 KPI marketing, Kalender konten mingguan (Sen–Min), Ide konten, Campaign & aktivitas promosi,
 * dan Paket & promo (harga jual saja tanpa biaya internal/margin).
 */
export function MarketingDashboardView({ data }: { data: Dashboard }) {
  const canMarketing = useCan('marketing', 'V');
  const canPackages = useCan('packages', 'V');
  const canViewPrice = useCapability('packages:view_price');

  const weekDays = currentWeekDays();
  const from = weekDays[0]?.iso ?? '';
  const to = weekDays[6]?.iso ?? '';

  const calendar = useQuery({
    ...calendarQuery(from, to),
    enabled: canMarketing && Boolean(from && to),
    throwOnError: false,
  });
  const ideas = useQuery({
    ...ideaListQuery({ page: 1, limit: 3 }),
    enabled: canMarketing,
    throwOnError: false,
  });
  const campaigns = useQuery({
    ...campaignListQuery({ page: 1, limit: 3 }),
    enabled: canMarketing,
    throwOnError: false,
  });
  const activities = useQuery({
    ...activityListQuery({ page: 1, limit: 3 }),
    enabled: canMarketing,
    throwOnError: false,
  });
  const packages = useQuery({
    ...packageListQuery({ page: 1, limit: 3 }),
    enabled: canPackages,
    throwOnError: false,
  });

  const weekContents = calendar.data?.contents ?? [];

  return (
    <>
      {canMarketing || canPackages ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
          {canMarketing ? (
            <>
              <StatCard
                label="Campaign aktif"
                value={data.marketing?.activeCampaigns ?? campaigns.data?.meta.total ?? 0}
                note="Status Active"
              />
              <StatCard
                label="Konten terjadwal"
                value={data.marketing?.contentsThisWeek ?? weekContents.length}
                note="Pekan ini"
              />
              <StatCard
                label="Ide konten"
                value={ideas.data?.meta.total ?? 0}
                note="Belum dijadwalkan"
              />
            </>
          ) : null}
          {canPackages ? (
            <StatCard
              label="Paket & promo"
              value={packages.data?.meta.total ?? 0}
              note={canViewPrice ? 'Informasi dan harga jual' : 'Informasi paket'}
            />
          ) : null}
        </div>
      ) : null}

      {canMarketing ? (
        <div className="grid items-start gap-6 lg:grid-cols-[728fr_352fr]">
          <ListCard
            title="Kalender konten"
            action={{ label: 'Marketing', href: '/marketing?bagian=kalender' as Route }}
            footer="Kalender menyimpan rencana, materi dan tautan; tanpa publikasi otomatis ke media sosial."
          >
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-7">
              {weekDays.map((day) => {
                const items = weekContents.filter((item) => item.plannedDate === day.iso);
                return (
                  <div
                    key={day.iso}
                    className="flex min-h-32 flex-col gap-1.5 rounded-xl bg-secondary/45 p-2"
                  >
                    <p className="text-xs font-medium text-muted-foreground">{day.label}</p>
                    {items.map((item) => (
                      <Link
                        key={item.id}
                        href="/marketing?bagian=kalender"
                        className="rounded-lg border border-border/70 bg-card/85 p-2 text-xs transition-colors hover:bg-card"
                      >
                        <p className="truncate font-semibold text-foreground">
                          {item.platform?.name ?? 'Konten'}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-muted-foreground">{item.title}</p>
                      </Link>
                    ))}
                  </div>
                );
              })}
            </div>
          </ListCard>

          <ListCard
            title="Ide konten"
            action={{ label: 'Marketing', href: '/marketing?bagian=ide' as Route }}
          >
            {(ideas.data?.items.length ?? 0) === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada ide konten.</p>
            ) : (
              <ul>
                {(ideas.data?.items ?? []).map((idea) => (
                  <ListItem
                    key={idea.id}
                    icon={<FileTextIcon />}
                    title={idea.title}
                    description={
                      [idea.campaign?.name, idea.package?.name].filter(Boolean).join(' · ') ||
                      'Tautan campaign/paket'
                    }
                  />
                ))}
              </ul>
            )}
          </ListCard>
        </div>
      ) : null}

      {canMarketing || canPackages ? (
        <div
          className={cn('grid items-start gap-6', canMarketing && canPackages && 'lg:grid-cols-2')}
        >
          {canMarketing ? (
            <ListCard
              title="Campaign & aktivitas promosi"
              action={{ label: 'Campaign', href: '/marketing' }}
            >
              {(campaigns.data?.items.length ?? 0) === 0 &&
              (activities.data?.items.length ?? 0) === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">
                  Belum ada campaign atau aktivitas promosi.
                </p>
              ) : (
                <ul>
                  {(campaigns.data?.items ?? []).slice(0, 1).map((campaign) => (
                    <ListItem
                      key={`c-${campaign.id}`}
                      icon={<MegaphoneIcon />}
                      title={campaign.name}
                      description={
                        [
                          campaign.startDate || campaign.endDate
                            ? `${formatDate(campaign.startDate)} – ${formatDate(campaign.endDate)}`
                            : null,
                          campaign.packages.map((pkg) => pkg.name).join(', ') || null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Rencana campaign'
                      }
                      badge={{ tone: 'success', label: 'Active' }}
                      action={{
                        label: 'Buka',
                        href: `/marketing/campaigns/${campaign.id}` as Route,
                      }}
                    />
                  ))}
                  {(activities.data?.items ?? []).slice(0, 2).map((activity) => (
                    <ListItem
                      key={`a-${activity.id}`}
                      icon={<MegaphoneIcon />}
                      title={activity.name}
                      description={
                        [
                          activity.campaign?.name,
                          activity.plannedDate ? formatDate(activity.plannedDate) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Aktivitas promosi'
                      }
                      badge={{ tone: statusTone(activity.status), label: activity.status }}
                      action={{ label: 'Buka', href: '/marketing?bagian=aktivitas' as Route }}
                    />
                  ))}
                </ul>
              )}
            </ListCard>
          ) : null}

          {canPackages ? (
            <ListCard
              title="Paket & promo"
              action={{ label: 'Packages', href: '/packages' }}
              footer={
                canViewPrice
                  ? 'Harga jual tampil untuk pemasaran; biaya internal, honor, biaya vendor dan margin tidak ditampilkan.'
                  : 'Informasi paket tampil sesuai hak akses Anda; harga dan biaya internal tidak ditampilkan.'
              }
            >
              {(packages.data?.items.length ?? 0) === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">Belum ada paket aktif.</p>
              ) : (
                <ul>
                  {(packages.data?.items ?? []).map((pkg) => {
                    const price = pkg.currentVersion?.publicPrice;
                    return (
                      <ListItem
                        key={pkg.id}
                        icon={<PackageIcon />}
                        title={pkg.name}
                        description={
                          canViewPrice && price !== null && price !== undefined
                            ? `Informasi paket · harga jual ${formatRupiah(price)}`
                            : `Informasi paket · ${pkg.code}`
                        }
                        action={{ label: 'Lihat', href: `/packages/${pkg.id}` as Route }}
                      />
                    );
                  })}
                </ul>
              )}
            </ListCard>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
