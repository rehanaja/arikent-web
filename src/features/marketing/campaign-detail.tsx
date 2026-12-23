'use client';

import { useQuery } from '@tanstack/react-query';
import { HistoryIcon, InfoIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { Button, buttonVariants } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import { CreateActivitySheet } from './activity-sheet';
import {
  activityListQuery,
  calendarQuery,
  campaignQuery,
  marketingKeys,
  updateCampaign,
} from './api';
import { DetailDialog } from './detail-dialog';
import { campaignBody, campaignFields, usePlanOptions } from './fields';

/** Halaman Detail Campaign (Figma Desktop 118:6062). */
export function CampaignDetail({ id }: { id: string }) {
  const detail = useQuery(campaignQuery(id));
  const options = usePlanOptions();
  const canEdit = useCan('marketing', 'E');
  const canCreate = useCan('marketing', 'C');
  const canPackages = useCan('packages', 'V');

  const activities = useQuery({
    ...activityListQuery({ page: 1, limit: 100 }),
    throwOnError: false,
  });
  const year = new Date().getFullYear();
  const calendar = useQuery({
    ...calendarQuery(`${String(year)}-01-01`, `${String(year + 1)}-12-31`),
    throwOnError: false,
  });

  return (
    <RequirePermission module="marketing">
      <QueryState query={detail}>
        {(campaign) => {
          const linkedActivities = (activities.data?.items ?? []).filter(
            (item) => item.campaign?.id === campaign.id,
          );
          const linkedContents = (calendar.data?.contents ?? []).filter(
            (item) => item.campaign?.id === campaign.id,
          );
          const period =
            campaign.startDate || campaign.endDate
              ? `${formatDate(campaign.startDate)} – ${formatDate(campaign.endDate)}`
              : '—';

          return (
            <>
              <PageHeader
                title={`Campaign · ${campaign.name}`}
                description="Rencana campaign, aktivitas promosi, ide dan kalender konten media sosial."
                actions={
                  <>
                    {canEdit ? (
                      <FormDialog
                        trigger={
                          <Button variant="outline" className="bg-card">
                            Ubah
                          </Button>
                        }
                        title="Ubah campaign"
                        fields={campaignFields(options)}
                        initial={{
                          name: campaign.name,
                          objective: campaign.objective ?? '',
                          startDate: campaign.startDate ?? '',
                          endDate: campaign.endDate ?? '',
                          packageIds: campaign.packages.map((item) => item.id),
                          materials: campaign.materials.map((item) => ({
                            name: item.name,
                            url: item.url,
                          })),
                          notes: campaign.notes ?? '',
                        }}
                        submitLabel="Simpan"
                        invalidate={[marketingKeys.all, activityHistoryKeys.all]}
                        onSubmit={(values) => updateCampaign(campaign.id, campaignBody(values))}
                      />
                    ) : null}
                    {canCreate ? (
                      <CreateActivitySheet
                        defaultCampaignId={campaign.id}
                        trigger={
                          <Button variant="outline" className="bg-card">
                            Tambah aktivitas
                          </Button>
                        }
                      />
                    ) : null}
                  </>
                }
              />

              <AttributionBar
                createdBy={campaign.createdBy}
                createdAt={campaign.createdAt}
                updatedBy={campaign.updatedBy}
                updatedAt={campaign.updatedAt}
              />

              <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
                <div className="flex flex-col gap-4">
                  <Section title="Ringkasan campaign">
                    <Details
                      items={[
                        ['Tujuan', campaign.objective],
                        ['Periode', period],
                        ['Catatan', campaign.notes],
                      ]}
                    />
                  </Section>

                  <Section
                    title="Aktivitas & konten"
                    actions={
                      <Link
                        href="/marketing?bagian=kalender"
                        className={cn(
                          buttonVariants({ variant: 'ghost', size: 'sm' }),
                          'text-xs font-medium text-primary hover:text-primary-hover',
                        )}
                      >
                        Lihat kalender
                      </Link>
                    }
                  >
                    {linkedActivities.length === 0 && linkedContents.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Belum ada aktivitas atau konten pada campaign ini.
                      </p>
                    ) : (
                      <ul className="divide-y divide-border">
                        {linkedActivities.map((item) => (
                          <li
                            key={`act-${item.id}`}
                            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div
                              aria-hidden="true"
                              className="hidden size-9 shrink-0 items-center justify-center rounded-lg glass-subtle sm:flex"
                            >
                              <HistoryIcon className="size-4 text-muted-foreground" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                Aktivitas promosi · {item.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {item.plannedDate
                                  ? formatDate(item.plannedDate)
                                  : 'Tanggal rencana belum diisi'}
                                {item.platform ? ` · ${item.platform.name}` : ''}
                              </p>
                            </div>
                            <DetailDialog kind="activity" id={item.id} name={item.name} />
                          </li>
                        ))}
                        {linkedContents.map((item) => (
                          <li
                            key={`cnt-${item.id}`}
                            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div
                              aria-hidden="true"
                              className="hidden size-9 shrink-0 items-center justify-center rounded-lg glass-subtle sm:flex"
                            >
                              <HistoryIcon className="size-4 text-muted-foreground" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">Konten · {item.title}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {[item.platform?.name, formatDate(item.plannedDate)]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                            <DetailDialog kind="content" id={item.id} name={item.title} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </Section>
                </div>

                <div className="flex flex-col gap-4">
                  <Section title="Paket tertaut">
                    {campaign.packages.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Belum ada paket tertaut.</p>
                    ) : (
                      <ul className="divide-y divide-border">
                        {campaign.packages.map((pkg) => (
                          <li
                            key={pkg.id}
                            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{pkg.name}</p>
                              <p className="text-xs text-muted-foreground">Informasi paket/promo</p>
                            </div>
                            {canPackages ? (
                              <Link
                                href={`/packages/${pkg.id}` as Route}
                                className={cn(
                                  buttonVariants({ variant: 'ghost', size: 'sm' }),
                                  'text-xs',
                                )}
                              >
                                Buka
                              </Link>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Section>

                  <Section title="Materi & tautan">
                    {campaign.materials.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Belum ada materi tertaut.</p>
                    ) : (
                      <ul className="divide-y divide-border">
                        {campaign.materials.map((item) => {
                          const safeUrl = /^https?:\/\//i.test(item.url);
                          return (
                            <li
                              key={`${item.name}:${item.url}`}
                              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{item.name}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {safeUrl ? 'Tautan' : item.url}
                                </p>
                              </div>
                              {safeUrl ? (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={cn(
                                    buttonVariants({ variant: 'ghost', size: 'sm' }),
                                    'text-xs',
                                  )}
                                >
                                  Buka
                                </a>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Section>
                </div>
              </div>

              <ActivityHistorySection objectType="campaign" objectId={campaign.id} />

              <div className="flex items-start gap-2 rounded-lg bg-info px-4 py-3 text-xs leading-4 text-info-foreground">
                <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  Campaign tidak membuka data client, booking, invoice atau finance. Tautan paket
                  hanya menampilkan informasi paket/promo.
                </p>
              </div>
            </>
          );
        }}
      </QueryState>
    </RequirePermission>
  );
}
