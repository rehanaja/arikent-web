'use client';

import { useQuery } from '@tanstack/react-query';
import type { Route } from 'next';
import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { StatusBadge, type StatusTone } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';
import { cn } from '@/lib/utils';

import { CreateActivitySheet } from './activity-sheet';
import {
  type Activity,
  activityListQuery,
  type Campaign,
  campaignListQuery,
  type Content,
  createCampaign,
  createContent,
  createIdea,
  deleteActivity,
  deleteCampaign,
  deleteContent,
  deleteIdea,
  type Idea,
  ideaListQuery,
  marketingKeys,
  type PlanStatus,
  updateActivity,
  updateCampaign,
  updateContent,
  updateIdea,
} from './api';
import { CalendarSection } from './calendar-section';
import { DetailDialog } from './detail-dialog';
import {
  activityBody,
  activityFields,
  campaignBody,
  campaignFields,
  contentBody,
  contentFields,
  ideaBody,
  ideaFields,
  usePlanOptions,
} from './fields';
import { RowActions } from './row-actions';

type View = 'campaign' | 'aktivitas' | 'ide' | 'kalender';

const TABS: { key: View; label: string }[] = [
  { key: 'campaign', label: 'Campaign' },
  { key: 'aktivitas', label: 'Aktivitas Promosi' },
  { key: 'ide', label: 'Ide Konten' },
  { key: 'kalender', label: 'Kalender Konten' },
];

function PlanStatusBadge({ status }: { status: PlanStatus }) {
  const tone: StatusTone =
    status === 'Active' || status === 'Completed'
      ? 'success'
      : status === 'Scheduled'
        ? 'info'
        : status === 'Paused'
          ? 'warning'
          : 'neutral';
  return <StatusBadge tone={tone} label={status} />;
}

function CampaignActions({ row }: { row: Campaign }) {
  const options = usePlanOptions();
  return (
    <RowActions
      name={row.name}
      detail={<TextLink href={`/marketing/campaigns/${row.id}` as Route}>Buka</TextLink>}
      fields={campaignFields(options)}
      initial={{
        name: row.name,
        objective: row.objective ?? '',
        startDate: row.startDate ?? '',
        endDate: row.endDate ?? '',
        packageIds: row.packages.map((item) => item.id),
        materials: row.materials.map((item) => ({ name: item.name, url: item.url })),
        notes: row.notes ?? '',
      }}
      update={(values) => updateCampaign(row.id, campaignBody(values))}
      remove={() => deleteCampaign(row.id)}
    />
  );
}

const linkInitial = (row: Activity | Content | Idea) => ({
  campaignId: row.campaign?.id ?? '',
  packageId: row.package?.id ?? '',
  materialUrl: row.materialUrl ?? '',
  notes: row.notes ?? '',
});

function ActivityActions({ row }: { row: Activity }) {
  const options = usePlanOptions();
  return (
    <RowActions
      name={row.name}
      detail={<DetailDialog kind="activity" id={row.id} name={row.name} />}
      fields={activityFields(options)}
      initial={{
        ...linkInitial(row),
        name: row.name,
        platformId: row.platform?.id ?? '',
        plannedDate: row.plannedDate ?? '',
        status: row.status,
      }}
      update={(values) => updateActivity(row.id, activityBody(values))}
      remove={() => deleteActivity(row.id)}
    />
  );
}

function IdeaCard({ row }: { row: Idea }) {
  const options = usePlanOptions();
  const canSchedule = useCan('marketing', 'C');
  const safeUrl = row.materialUrl && /^https?:\/\//i.test(row.materialUrl);

  return (
    <article className="flex flex-col gap-3 rounded-2xl glass-panel p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base leading-6 font-semibold">{row.title}</h3>
        {canSchedule ? (
          <FormDialog
            trigger={
              <Button variant="ghost" size="sm" className="shrink-0 text-xs font-medium">
                Jadwalkan
              </Button>
            }
            title="Jadwalkan ide"
            fields={[
              { name: 'plannedDate', label: 'Tanggal', kind: 'date', required: true },
              {
                name: 'platformId',
                label: 'Platform',
                kind: 'select',
                options: options.platforms,
              },
            ]}
            submitLabel="Jadwalkan"
            successMessage="Konten dijadwalkan"
            invalidate={[marketingKeys.all]}
            onSubmit={(values) =>
              createContent({
                ideaId: row.id,
                plannedDate: values.text('plannedDate'),
                platformId: values.optional('platformId'),
                status: 'Scheduled',
              })
            }
          />
        ) : null}
      </div>

      {row.notes ? (
        <p className="text-sm leading-5 text-secondary-foreground">{row.notes}</p>
      ) : null}

      <dl className="grid grid-cols-[96px_1fr] gap-y-1.5 text-xs">
        <dt className="text-muted-foreground">Campaign</dt>
        <dd className="truncate font-medium text-foreground">{row.campaign?.name ?? '—'}</dd>

        <dt className="text-muted-foreground">Paket</dt>
        <dd className="truncate font-medium text-foreground">{row.package?.name ?? '—'}</dd>

        <dt className="text-muted-foreground">Tautan materi</dt>
        <dd className="truncate">
          {safeUrl ? (
            <a
              href={row.materialUrl ?? '#'}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              Tautan
            </a>
          ) : (
            <span className="text-muted-foreground">{row.materialUrl ?? '—'}</span>
          )}
        </dd>
      </dl>

      <div className="mt-auto border-t border-border pt-2.5">
        <RowActions
          name={row.title}
          fields={ideaFields(options)}
          initial={{ ...linkInitial(row), title: row.title }}
          update={(values) => updateIdea(row.id, ideaBody(values))}
          remove={() => deleteIdea(row.id)}
        />
      </div>
    </article>
  );
}

function ContentActions({ row }: { row: Content }) {
  const options = usePlanOptions();
  return (
    <RowActions
      name={row.title}
      detail={<DetailDialog kind="content" id={row.id} name={row.title} />}
      fields={contentFields(options)}
      initial={{
        ...linkInitial(row),
        title: row.title,
        platformId: row.platform?.id ?? '',
        plannedDate: row.plannedDate,
        status: row.status,
      }}
      update={(values) => updateContent(row.id, contentBody(values))}
      remove={() => deleteContent(row.id)}
    />
  );
}

const campaigns = createDataColumns<Campaign>();
const campaignColumns = campaigns.columns([
  campaigns.accessor('name', {
    header: 'Campaign',
    cell: (info) => (
      <TextLink href={`/marketing/campaigns/${info.row.original.id}` as Route}>
        {info.getValue()}
      </TextLink>
    ),
  }),
  campaigns.display({
    id: 'period',
    header: 'Periode',
    cell: (info) =>
      info.row.original.startDate || info.row.original.endDate
        ? `${formatDate(info.row.original.startDate)} – ${formatDate(info.row.original.endDate)}`
        : '—',
  }),
  campaigns.display({
    id: 'packages',
    header: 'Paket tertaut',
    cell: (info) => info.row.original.packages.map((item) => item.name).join(', ') || '—',
  }),
  campaigns.display({
    id: 'materials',
    header: 'Materi',
    cell: (info) => `${String(info.row.original.materials.length)} materi`,
  }),
  campaigns.accessor('updatedAt', {
    header: 'Diperbarui',
    cell: (info) => formatDate(info.getValue()),
  }),
  campaigns.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => <CampaignActions row={info.row.original} />,
    meta: { align: 'right' },
  }),
]);

const activities = createDataColumns<Activity>();
const activityColumns = activities.columns([
  activities.accessor('name', { header: 'Aktivitas' }),
  activities.display({
    id: 'campaign',
    header: 'Campaign',
    cell: (info) => info.row.original.campaign?.name ?? '—',
  }),
  activities.display({
    id: 'package',
    header: 'Paket',
    cell: (info) => info.row.original.package?.name ?? '—',
  }),
  activities.display({
    id: 'platform',
    header: 'Platform',
    cell: (info) => info.row.original.platform?.name ?? '—',
  }),
  activities.accessor('plannedDate', {
    header: 'Rencana',
    cell: (info) => formatDate(info.getValue()),
  }),
  activities.accessor('status', {
    header: 'Status',
    cell: (info) => <PlanStatusBadge status={info.getValue()} />,
  }),
  activities.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => <ActivityActions row={info.row.original} />,
    meta: { align: 'right' },
  }),
]);

/** Tab 3 (Figma 118:6743): Ide Konten dalam grid 3 kartu kaca. */
function IdeaGrid() {
  const { get } = useFilterParams();
  const options = usePlanOptions();
  const search = get('search').trim();
  const campaignId = get('campaign');
  const packageId = get('paket');
  const list = useQuery(ideaListQuery({ page: 1, limit: 100, ...(search ? { search } : {}) }));

  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari ide" />
        <SelectFilter label="Campaign" name="campaign" options={options.campaigns} />
        <SelectFilter label="Paket" name="paket" options={options.packages} />
      </FilterBar>
      <QueryState query={list}>
        {(page) => {
          const filtered = page.items.filter((item) => {
            if (campaignId && item.campaign?.id !== campaignId) return false;
            if (packageId && item.package?.id !== packageId) return false;
            return true;
          });
          return (
            <div className="flex flex-col gap-3">
              <p className="text-right text-xs text-muted-foreground">
                {String(filtered.length)} ide
              </p>
              {filtered.length === 0 ? (
                <div className="rounded-2xl glass-panel p-6 text-sm text-muted-foreground">
                  Belum ada ide konten yang sesuai filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((row) => (
                    <IdeaCard key={row.id} row={row} />
                  ))}
                </div>
              )}
            </div>
          );
        }}
      </QueryState>
    </>
  );
}

function PlanList({ view }: { view: 'campaign' | 'aktivitas' }) {
  const search = useFilterParams().get('search').trim();
  const filter = search ? { search } : {};
  return (
    <>
      <FilterBar>
        <SearchFilter label={view === 'campaign' ? 'Cari campaign' : 'Cari aktivitas'} />
      </FilterBar>
      {view === 'campaign' ? (
        <DataTable
          label="Daftar campaign"
          columns={campaignColumns}
          getRowId={(row) => row.id}
          query={(params) => campaignListQuery({ ...params, ...filter })}
        />
      ) : (
        <DataTable
          label="Daftar aktivitas promo"
          columns={activityColumns}
          getRowId={(row) => row.id}
          query={(params) => activityListQuery({ ...params, ...filter })}
        />
      )}
    </>
  );
}

const CREATE_LABELS: Record<View, string> = {
  campaign: 'Buat campaign',
  aktivitas: 'Buat aktivitas',
  ide: 'Tambah ide',
  kalender: 'Jadwalkan konten',
};

function Create({ view }: { view: View }) {
  const options = usePlanOptions();
  if (view === 'aktivitas') {
    return (
      <CreateActivitySheet
        trigger={<ActionButton variant="default">{CREATE_LABELS[view]}</ActionButton>}
      />
    );
  }
  const fields = {
    campaign: campaignFields,
    ide: ideaFields,
    kalender: contentFields,
  }[view](options);

  return (
    <FormDialog
      trigger={<ActionButton variant="default">{CREATE_LABELS[view]}</ActionButton>}
      title={CREATE_LABELS[view]}
      fields={fields}
      initial={{ status: view === 'kalender' ? 'Scheduled' : 'Draft' }}
      submitLabel="Simpan"
      invalidate={[marketingKeys.all]}
      onSubmit={(values) => {
        if (view === 'campaign') return createCampaign(campaignBody(values));
        if (view === 'ide') return createIdea(ideaBody(values));
        return createContent(contentBody(values));
      }}
    />
  );
}

function Marketing() {
  const { get, set } = useFilterParams();
  const value = get('bagian');
  const view: View =
    (['aktivitas', 'ide', 'kalender'] as const).find((item) => item === value) ?? 'campaign';
  const canCreate = useCan('marketing', 'C');

  return (
    <>
      <PageHeader
        title="Marketing"
        description="Rencana campaign, aktivitas promosi, ide dan kalender konten media sosial."
        actions={canCreate ? <Create key={view} view={view} /> : null}
      />
      <div
        role="tablist"
        aria-label="Bagian marketing"
        className="flex gap-1 overflow-x-auto border-b border-border pb-2"
      >
        {TABS.map((item) => {
          const active = view === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                set('bagian', item.key === 'campaign' ? '' : item.key);
              }}
              className={cn(
                'shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-selected text-primary'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {view === 'kalender' ? (
        <CalendarSection renderActions={(row) => <ContentActions row={row} />} />
      ) : view === 'ide' ? (
        <IdeaGrid />
      ) : (
        <PlanList view={view} />
      )}
    </>
  );
}

export function MarketingPage() {
  return (
    <RequirePermission module="marketing">
      <Suspense>
        <Marketing />
      </Suspense>
    </RequirePermission>
  );
}
