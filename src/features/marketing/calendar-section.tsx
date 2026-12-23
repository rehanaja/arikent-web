'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronLeftIcon, ChevronRightIcon, InfoIcon } from 'lucide-react';
import { useState } from 'react';

import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { SearchInput } from '@/components/common/search-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDate, formatDayMonth } from '@/lib/format';
import { cn } from '@/lib/utils';

import { calendarQuery, type Content } from './api';
import { DetailDialog } from './detail-dialog';
import { usePlanOptions } from './fields';

type CalendarMode = 'harian' | 'mingguan' | 'bulanan';

const ALL = '__all__';

function toIsoDate(date: Date): string {
  return `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function startOfWeek(reference: Date): Date {
  const local = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const offset = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - offset);
  return local;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function rangeFor(anchor: Date, mode: CalendarMode): { from: string; to: string; days: Date[] } {
  if (mode === 'harian') {
    const day = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
    const iso = toIsoDate(day);
    return { from: iso, to: iso, days: [day] };
  }
  if (mode === 'mingguan') {
    const monday = startOfWeek(anchor);
    const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    return {
      from: toIsoDate(monday),
      to: toIsoDate(addDays(monday, 6)),
      days,
    };
  }
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const days = Array.from({ length: last.getDate() }, (_, i) => addDays(first, i));
  return { from: toIsoDate(first), to: toIsoDate(last), days };
}

function rangeLabel(anchor: Date, mode: CalendarMode, days: Date[]): string {
  if (mode === 'harian') return formatDate(toIsoDate(anchor));
  if (mode === 'mingguan') {
    const first = days[0];
    const last = days[6];
    if (!first || !last) return '';
    return `${formatDayMonth(toIsoDate(first))}–${formatDate(toIsoDate(last))}`;
  }
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(anchor);
}

/** Tab "Kalender Konten" dengan grid swimlane Harian / Mingguan / Bulanan (Figma 118:6977). */
export function CalendarSection({
  renderActions,
}: {
  renderActions: (row: Content) => React.ReactNode;
}) {
  const [mode, setMode] = useState<CalendarMode>('mingguan');
  const [anchor, setAnchor] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const options = usePlanOptions();

  const { from, to, days } = rangeFor(anchor, mode);
  const data = useQuery(calendarQuery(from, to));

  const shift = (direction: -1 | 1) => {
    setAnchor((current) => {
      if (mode === 'harian') return addDays(current, direction);
      if (mode === 'mingguan') return addDays(current, direction * 7);
      return new Date(current.getFullYear(), current.getMonth() + direction, 1);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
          <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:w-56">
            <Label htmlFor="cal-search">Cari</Label>
            <SearchInput
              id="cal-search"
              value={search}
              placeholder="Cari konten…"
              onChange={(event) => {
                setSearch(event.target.value);
              }}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1 sm:w-44">
            <Label>Campaign</Label>
            <Select
              value={campaignFilter || ALL}
              onValueChange={(value) => {
                setCampaignFilter(value === ALL ? '' : value);
              }}
            >
              <SelectTrigger className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua</SelectItem>
                {options.campaigns.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-1 sm:w-44">
            <Label>Platform</Label>
            <Select
              value={platformFilter || ALL}
              onValueChange={(value) => {
                setPlatformFilter(value === ALL ? '' : value);
              }}
            >
              <SelectTrigger className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Semua</SelectItem>
                {options.platforms.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-card p-0.5">
            {(
              [
                ['harian', 'Harian'],
                ['mingguan', 'Mingguan'],
                ['bulanan', 'Bulanan'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                }}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  mode === key
                    ? 'bg-selected text-primary'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="bg-card"
              aria-label="Periode sebelumnya"
              onClick={() => {
                shift(-1);
              }}
            >
              <ChevronLeftIcon className="size-4" aria-hidden="true" />
            </Button>
            <span className="min-w-32 text-center text-xs font-medium">
              {rangeLabel(anchor, mode, days)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="bg-card"
              aria-label="Periode berikutnya"
              onClick={() => {
                shift(1);
              }}
            >
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <QueryState query={data}>
        {(calendar) => {
          const term = search.trim().toLowerCase();
          const contents = calendar.contents.filter((item) => {
            if (term && !item.title.toLowerCase().includes(term)) return false;
            if (campaignFilter && item.campaign?.id !== campaignFilter) return false;
            if (platformFilter && item.platform?.id !== platformFilter) return false;
            return true;
          });
          const activities = calendar.activities.filter((item) => {
            if (term && !item.name.toLowerCase().includes(term)) return false;
            if (campaignFilter && item.campaign?.id !== campaignFilter) return false;
            if (platformFilter && item.platform?.id !== platformFilter) return false;
            return true;
          });

          if (mode === 'bulanan') {
            const rows = [
              ...contents.map((item) => ({
                key: item.id,
                date: item.plannedDate,
                name: item.title,
                campaign: item.campaign?.name ?? 'Tanpa campaign',
                platform: item.platform?.name ?? '—',
                status: item.status,
                content: item,
              })),
              ...activities.map((item) => ({
                key: `act-${item.id}`,
                date: item.plannedDate ?? '',
                name: item.name,
                campaign: item.campaign?.name ?? 'Aktivitas promosi',
                platform: item.platform?.name ?? '—',
                status: item.status,
                content: null,
              })),
            ].sort((a, b) => a.date.localeCompare(b.date));

            return (
              <div className="overflow-hidden rounded-2xl glass-panel px-4 md:rounded-xl md:border md:bg-card md:p-0 md:backdrop-blur-none">
                <ListTable
                  label="Kalender konten bulanan"
                  rows={rows}
                  rowKey={(row) => row.key}
                  empty="Tidak ada jadwal pada bulan ini."
                  columns={[
                    { header: 'Tanggal', cell: (row) => formatDate(row.date) },
                    { header: 'Judul', cell: (row) => row.name },
                    { header: 'Campaign', cell: (row) => row.campaign },
                    { header: 'Platform', cell: (row) => row.platform },
                    { header: 'Status', cell: (row) => row.status },
                    {
                      header: 'Aksi',
                      align: 'right',
                      cell: (row) => (row.content ? renderActions(row.content) : null),
                    },
                  ]}
                />
              </div>
            );
          }

          // Swimlane mingguan / harian (Figma 118:6977).
          interface Lane {
            key: string;
            title: string;
            subtitle: string;
            items: Content[];
          }
          const laneMap = new Map<string, Lane>();
          for (const item of contents) {
            const key = item.campaign?.id ?? '__none__';
            const existing = laneMap.get(key);
            if (existing) {
              existing.items.push(item);
            } else {
              laneMap.set(key, {
                key,
                title: item.campaign?.name ?? 'Tanpa campaign',
                subtitle: item.campaign ? 'Campaign' : 'Ide terjadwal',
                items: [item],
              });
            }
          }
          for (const act of activities) {
            const key = `act:${act.id}`;
            if (!laneMap.has(key)) {
              laneMap.set(key, {
                key,
                title: act.name,
                subtitle: 'Aktivitas promosi',
                items: [],
              });
            }
          }
          const lanes = [...laneMap.values()];

          return (
            <div className="overflow-x-auto rounded-2xl border glass-panel bg-card/85">
              {lanes.length === 0 ? (
                <p className="p-6 text-sm text-muted-foreground">
                  Tidak ada konten atau aktivitas terjadwal pada periode ini.
                </p>
              ) : (
                <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50 text-muted-foreground">
                      <th className="w-48 px-4 py-3 font-medium">Campaign / aktivitas</th>
                      {days.map((day) => (
                        <th key={toIsoDate(day)} className="min-w-28 px-3 py-3 font-medium">
                          {formatDayMonth(toIsoDate(day))}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {lanes.map((lane) => (
                      <tr key={lane.key} className="align-top">
                        <th scope="row" className="px-4 py-3 font-normal">
                          <p className="text-sm font-medium text-foreground">{lane.title}</p>
                          <p className="text-xs text-muted-foreground">{lane.subtitle}</p>
                        </th>
                        {days.map((day) => {
                          const iso = toIsoDate(day);
                          const cellItems = lane.items.filter((item) => item.plannedDate === iso);
                          return (
                            <td key={iso} className="px-2 py-2.5">
                              <div className="flex flex-col gap-2">
                                {cellItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex flex-col gap-1 rounded-xl border border-info-foreground/35 bg-card p-2.5 shadow-xs"
                                  >
                                    <p className="font-semibold text-info-foreground">Konten</p>
                                    <p className="text-xs leading-4 font-medium text-foreground">
                                      {item.title}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                      {[
                                        item.platform?.name,
                                        item.materialUrl ? 'tautan materi' : item.status,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </p>
                                    <div className="pt-1">
                                      <DetailDialog kind="content" id={item.id} name={item.title} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        }}
      </QueryState>

      <div className="flex items-start gap-2 rounded-lg bg-info px-4 py-3 text-xs leading-4 text-info-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Kalender menyimpan rencana, materi dan tautan. Tidak ada publikasi otomatis atau klaim
          konten sudah tayang di platform sosial.
        </p>
      </div>
    </div>
  );
}
