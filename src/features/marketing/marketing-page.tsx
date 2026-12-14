'use client';

import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';

import { createDataColumns, DataTable } from '@/components/common/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/filters';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCan } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';

import {
  type Activity,
  activityListQuery,
  calendarQuery,
  type Campaign,
  campaignListQuery,
  type Content,
  createActivity,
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
  updateActivity,
  updateCampaign,
  updateContent,
  updateIdea,
} from './api';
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

function CampaignActions({ row }: { row: Campaign }) {
  const options = usePlanOptions();
  return (
    <RowActions
      name={row.name}
      detail={<DetailDialog kind="campaign" id={row.id} name={row.name} />}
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

function IdeaActions({ row }: { row: Idea }) {
  const options = usePlanOptions();
  const canSchedule = useCan('marketing', 'C');
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {canSchedule ? (
        <FormDialog
          trigger={<ActionButton aria-label={`Jadwalkan ${row.title}`}>Jadwalkan</ActionButton>}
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
      <RowActions
        name={row.title}
        fields={ideaFields(options)}
        initial={{ ...linkInitial(row), title: row.title }}
        update={(values) => updateIdea(row.id, ideaBody(values))}
        remove={() => deleteIdea(row.id)}
      />
    </div>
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
  campaigns.accessor('name', { header: 'Nama' }),
  campaigns.accessor('startDate', {
    header: 'Mulai',
    cell: (info) => formatDate(info.getValue()),
  }),
  campaigns.accessor('endDate', {
    header: 'Selesai',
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
  activities.accessor('name', { header: 'Nama' }),
  activities.accessor('plannedDate', {
    header: 'Rencana',
    cell: (info) => formatDate(info.getValue()),
  }),
  activities.accessor('status', { header: 'Status' }),
  activities.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => <ActivityActions row={info.row.original} />,
    meta: { align: 'right' },
  }),
]);

const ideas = createDataColumns<Idea>();
const ideaColumns = ideas.columns([
  ideas.accessor('title', { header: 'Judul' }),
  ideas.display({
    id: 'campaign',
    header: 'Campaign',
    cell: (info) => info.row.original.campaign?.name ?? '—',
  }),
  ideas.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => <IdeaActions row={info.row.original} />,
    meta: { align: 'right' },
  }),
]);

function Calendar() {
  const { get, set } = useFilterParams();
  const month = get('bulan') || new Date().toLocaleDateString('sv-SE').slice(0, 7);
  const [year = 0, index = 1] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const data = useQuery(calendarQuery(`${month}-01`, `${month}-${String(lastDay)}`));

  return (
    <Section title="Kalender konten">
      <div className="flex flex-col gap-1 sm:w-48">
        <Label htmlFor="calendar-month">Bulan</Label>
        <Input
          id="calendar-month"
          type="month"
          value={month}
          onChange={(event) => {
            set('bulan', event.target.value);
          }}
        />
      </div>
      <QueryState query={data}>
        {(calendar) => (
          <ListTable
            label="Konten dan aktivitas bulan ini"
            rows={[
              ...calendar.contents.map((item) => ({
                key: item.id,
                date: item.plannedDate,
                name: item.title,
                type: 'Konten',
                status: item.status,
                content: item,
              })),
              ...calendar.activities.map((item) => ({
                key: item.id,
                date: item.plannedDate ?? '',
                name: item.name,
                type: 'Promo',
                status: item.status,
                content: null,
              })),
            ].sort((a, b) => a.date.localeCompare(b.date))}
            rowKey={(row) => row.key}
            empty="Tidak ada jadwal bulan ini."
            columns={[
              { header: 'Tanggal', cell: (row) => formatDate(row.date) },
              { header: 'Jenis', cell: (row) => row.type },
              { header: 'Judul', cell: (row) => row.name },
              { header: 'Status', cell: (row) => row.status },
              {
                header: 'Aksi',
                cell: (row) => (row.content ? <ContentActions row={row.content} /> : null),
              },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

function PlanList({ view }: { view: Exclude<View, 'kalender'> }) {
  const search = useFilterParams().get('search').trim();
  const filter = search ? { search } : {};
  return (
    <>
      <FilterBar>
        <SearchFilter label="Cari" />
      </FilterBar>
      {view === 'campaign' ? (
        <DataTable
          label="Daftar campaign"
          columns={campaignColumns}
          getRowId={(row) => row.id}
          query={(params) => campaignListQuery({ ...params, ...filter })}
        />
      ) : null}
      {view === 'aktivitas' ? (
        <DataTable
          label="Daftar aktivitas promo"
          columns={activityColumns}
          getRowId={(row) => row.id}
          query={(params) => activityListQuery({ ...params, ...filter })}
        />
      ) : null}
      {view === 'ide' ? (
        <DataTable
          label="Daftar ide konten"
          columns={ideaColumns}
          getRowId={(row) => row.id}
          query={(params) => ideaListQuery({ ...params, ...filter })}
        />
      ) : null}
    </>
  );
}

const CREATE_LABELS: Record<View, string> = {
  campaign: 'Tambah campaign',
  aktivitas: 'Tambah aktivitas',
  ide: 'Tambah ide',
  kalender: 'Tambah konten',
};

function Create({ view }: { view: View }) {
  const options = usePlanOptions();
  const fields = {
    campaign: campaignFields,
    aktivitas: activityFields,
    ide: ideaFields,
    kalender: contentFields,
  }[view](options);
  return (
    <FormDialog
      trigger={<ActionButton variant="default">{CREATE_LABELS[view]}</ActionButton>}
      title={CREATE_LABELS[view]}
      fields={fields}
      initial={{ status: 'Draft' }}
      submitLabel="Simpan"
      invalidate={[marketingKeys.all]}
      onSubmit={(values) => {
        if (view === 'campaign') return createCampaign(campaignBody(values));
        if (view === 'aktivitas') return createActivity(activityBody(values));
        if (view === 'ide') return createIdea(ideaBody(values));
        return createContent(contentBody(values));
      }}
    />
  );
}

function Marketing() {
  const value = useFilterParams().get('bagian');
  const view: View =
    (['aktivitas', 'ide', 'kalender'] as const).find((item) => item === value) ?? 'campaign';
  const canCreate = useCan('marketing', 'C');
  return (
    <>
      <PageHeader
        title="Marketing"
        actions={canCreate ? <Create key={view} view={view} /> : null}
      />
      <FilterBar>
        <SelectFilter
          label="Bagian"
          name="bagian"
          allLabel="Campaign"
          options={[
            { value: 'aktivitas', label: 'Aktivitas promo' },
            { value: 'ide', label: 'Ide konten' },
            { value: 'kalender', label: 'Kalender' },
          ]}
        />
      </FilterBar>
      {view === 'kalender' ? <Calendar /> : <PlanList view={view} />}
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
