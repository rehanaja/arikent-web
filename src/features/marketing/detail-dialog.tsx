'use client';

import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

import { Details } from '@/components/common/details';
import { ActionButton } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { api, unwrap } from '@/lib/api';
import { formatDate } from '@/lib/format';

import { type Activity, type Campaign, type Content, marketingKeys } from './api';

const link = (url: string, label: string) =>
  // Tautan diisi pengguna: hanya http(s) yang boleh bisa diklik.
  /^https?:\/\//i.test(url) ? (
    <a
      key={url}
      className="mr-2 underline underline-offset-4"
      href={url}
      target="_blank"
      rel="noreferrer"
    >
      {label}
    </a>
  ) : (
    <span key={url} className="mr-2">
      {label}: {url}
    </span>
  );

function campaignItems(data: Campaign): [string, ReactNode][] {
  return [
    ['Tujuan', data.objective],
    ['Mulai', formatDate(data.startDate)],
    ['Selesai', formatDate(data.endDate)],
    ['Paket', data.packages.map((item) => item.name).join(', ')],
    [
      'Materi',
      data.materials.length > 0 ? data.materials.map((item) => link(item.url, item.name)) : null,
    ],
    ['Catatan', data.notes],
  ];
}

function planItems(data: Activity | Content): [string, ReactNode][] {
  return [
    ['Status', data.status],
    ['Tanggal rencana', formatDate(data.plannedDate)],
    ['Campaign', data.campaign?.name],
    ['Paket', data.package?.name],
    ['Platform', data.platform?.name],
    ['Materi', data.materialUrl ? link(data.materialUrl, 'Buka materi') : null],
    ['Catatan', data.notes],
  ];
}

const LOADERS = {
  campaign: async (id: string, signal: AbortSignal) =>
    campaignItems(
      await unwrap(api.GET('/api/v1/campaigns/{id}', { params: { path: { id } }, signal })),
    ),
  activity: async (id: string, signal: AbortSignal) =>
    planItems(
      await unwrap(api.GET('/api/v1/promo-activities/{id}', { params: { path: { id } }, signal })),
    ),
  content: async (id: string, signal: AbortSignal) =>
    planItems(
      await unwrap(api.GET('/api/v1/content-schedules/{id}', { params: { path: { id } }, signal })),
    ),
};

interface Target {
  kind: keyof typeof LOADERS;
  id: string;
}

function Body({ kind, id }: Target) {
  const detail = useQuery({
    queryKey: [...marketingKeys.detail(id), kind],
    queryFn: ({ signal }) => LOADERS[kind](id, signal),
  });
  return <QueryState query={detail}>{(items) => <Details items={items} />}</QueryState>;
}

export function DetailDialog({ kind, id, name }: Target & { name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <ActionButton aria-label={`Rincian ${name}`}>Rincian</ActionButton>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription className="sr-only">Rincian {name}</DialogDescription>
        </DialogHeader>
        <Body kind={kind} id={id} />
      </DialogContent>
    </Dialog>
  );
}
