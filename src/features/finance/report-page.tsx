'use client';

import { useQuery } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { Suspense, useMemo } from 'react';

import { BrandLogo } from '@/components/common/brand-logo';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatCard } from '@/features/dashboard/parts';
import { useCan } from '@/lib/auth';
import { EMPTY_VALUE, formatRupiah, formatRupiahCompact } from '@/lib/format';
import { useFilterParams } from '@/lib/url/use-filter-params';
import { cn } from '@/lib/utils';

import {
  categoriesQuery,
  type FinancialReport,
  reportEventsQuery,
  type ReportFilterParams,
  reportQuery,
} from './api';
import { ReportExportDialog } from './report-export-dialog';
import {
  buildPeriodOptions,
  defaultRangeForMode,
  formatPeriodRange,
  groupLabel,
  type PeriodMode,
  unvalidatedMeta,
} from './report-period';
import { ReportSourceTab } from './report-source-tab';

type ReportTab = 'ringkasan' | 'sumber';

const ALL = '__all__';

const PERIOD_MODES: { key: PeriodMode; label: string }[] = [
  { key: 'harian', label: 'Harian' },
  { key: 'mingguan', label: 'Mingguan' },
  { key: 'bulanan', label: 'Bulanan' },
  { key: 'khusus', label: 'Rentang khusus' },
];

function moneyOrDash(amount: number): string {
  return amount === 0 ? EMPTY_VALUE : formatRupiah(amount);
}

function SummaryTab({ data }: { data: FinancialReport }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        <div className="flex [&>*]:w-full" title={formatRupiah(data.grossIncome)}>
          <StatCard
            label="Pemasukan bruto tervalidasi"
            value={formatRupiahCompact(data.grossIncome)}
            note="Menurut tanggal penerimaan dana tervalidasi"
          />
        </div>
        <div className="flex [&>*]:w-full" title={formatRupiah(data.refunds)}>
          <StatCard
            label="Refund tervalidasi"
            value={formatRupiahCompact(data.refunds)}
            note="Subtotal sendiri; mengurangi penerimaan bersih"
          />
        </div>
        <div className="flex [&>*]:w-full" title={formatRupiah(data.operatingExpense)}>
          <StatCard
            label="Pengeluaran operasional tervalidasi"
            value={formatRupiahCompact(data.operatingExpense)}
            note="Menurut tanggal pengeluaran tervalidasi"
          />
        </div>
        <div className="flex [&>*]:w-full" title={formatRupiah(data.net)}>
          <StatCard
            label="Selisih realisasi"
            value={formatRupiahCompact(data.net)}
            note="Bruto − refund − pengeluaran operasional"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-6">
        <section
          aria-label="Realisasi per kategori"
          className="flex min-w-0 flex-col gap-4 rounded-2xl glass-panel p-4 sm:rounded-xl sm:p-6"
        >
          <h2 className="text-base leading-6 font-semibold">Realisasi per kategori</h2>
          <div className="hidden overflow-hidden rounded-xl border bg-card/75 md:block">
            <Table aria-label="Realisasi per kategori">
              <TableHeader>
                <TableRow className="bg-secondary/70">
                  <TableHead>Kategori</TableHead>
                  <TableHead className="w-36 text-right">Pemasukan</TableHead>
                  <TableHead className="w-32 text-right">Refund</TableHead>
                  <TableHead className="w-36 text-right">Pengeluaran</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.groups.map((row) => (
                  <TableRow key={row.group}>
                    <TableCell className="font-normal">{groupLabel(row.group)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {moneyOrDash(row.income)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {moneyOrDash(row.refund)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {moneyOrDash(row.expense)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul aria-label="Realisasi per kategori" className="divide-y divide-border md:hidden">
            {data.groups.map((row) => (
              <li key={row.group} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                <p className="text-sm leading-5 font-medium text-foreground">
                  {groupLabel(row.group)}
                </p>
                <dl className="grid grid-cols-3 gap-2 text-xs leading-4">
                  <div>
                    <dt className="text-muted-foreground">Pemasukan</dt>
                    <dd className="font-medium tabular-nums">{moneyOrDash(row.income)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Refund</dt>
                    <dd className="font-medium tabular-nums">{moneyOrDash(row.refund)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Pengeluaran</dt>
                    <dd className="font-medium tabular-nums">{moneyOrDash(row.expense)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="Belum tervalidasi · tidak dihitung"
          className="flex min-w-0 flex-col gap-3 rounded-2xl glass-panel p-4 sm:rounded-xl sm:p-6"
        >
          <h2 className="text-base leading-6 font-semibold">Belum tervalidasi · tidak dihitung</h2>
          <ul className="divide-y divide-border">
            {data.unvalidated.map((row) => (
              <li key={row.status} className="flex flex-col gap-0.5 py-3 first:pt-1">
                <p className="text-sm leading-5 font-medium text-foreground">{row.status}</p>
                <p className="text-xs leading-4 text-secondary-foreground">
                  {unvalidatedMeta(row.status, row.count, row.amount)}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-1 text-xs leading-4 text-muted-foreground">
            Ditampilkan terpisah dan tidak digabung ke angka realisasi (Q07 #5).
          </p>
        </section>
      </div>

      <div className="flex items-start gap-3 rounded-md bg-info p-3 text-xs leading-4 text-info-foreground print:hidden">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Refund tidak dimasukkan lagi ke pengeluaran operasional; satu arus kas hanya dihitung
          sekali. Tidak ada general ledger, pajak kompleks atau integrasi pembayaran otomatis di
          MVP.
        </p>
      </div>
    </div>
  );
}

function ReportContent() {
  const { get, set } = useFilterParams();
  const canExport = useCan('financial_reports', 'X');
  const canViewTransactions = useCan('income_expenses', 'V');
  const canViewEvents = useCan('event_operations', 'V');

  const rawTab = get('bagian');
  const tab: ReportTab = rawTab === 'sumber' && canViewTransactions ? 'sumber' : 'ringkasan';

  const rawMode = get('periode');
  const mode: PeriodMode =
    (['harian', 'mingguan', 'bulanan', 'khusus'] as const).find((item) => item === rawMode) ??
    'bulanan';

  const urlFrom = get('dari');
  const urlTo = get('sampai');
  const categoryId = get('kategori');
  const eventId = get('event');

  // Bawaan saat belum ada parameter tanggal: rentang sesuai mode (Bulanan → bulan berjalan).
  const isAllPeriods = urlFrom === 'all';
  const defaultRange = useMemo(
    () => (mode === 'khusus' ? { from: '', to: '' } : defaultRangeForMode(mode)),
    [mode],
  );
  const from = isAllPeriods ? '' : urlFrom || (mode === 'khusus' ? '' : defaultRange.from);
  const to = isAllPeriods ? '' : urlTo || (mode === 'khusus' ? '' : defaultRange.to);

  const filters: ReportFilterParams = {
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(eventId ? { eventId } : {}),
  };

  const periodOptions = useMemo(() => (mode === 'khusus' ? [] : buildPeriodOptions(mode)), [mode]);

  const selectedPeriodValue = useMemo(() => {
    if (mode === 'khusus') return '';
    if (!from && !to) return ALL;
    const key = `${from}|${to}`;
    return periodOptions.some((option) => option.value === key) ? key : '__custom__';
  }, [from, mode, periodOptions, to]);

  const periodLabel = formatPeriodRange(from || undefined, to || undefined);

  const report = useQuery(reportQuery(filters));
  const categories = useQuery({ ...categoriesQuery, enabled: canViewTransactions });
  const events = useQuery({ ...reportEventsQuery, enabled: canViewEvents });

  const activeCategories = useMemo(
    () => (categories.data ?? []).filter((item) => item.isActive),
    [categories.data],
  );
  const eventItems = events.data?.items ?? [];

  const handleModeChange = (nextMode: PeriodMode) => {
    set('periode', nextMode === 'bulanan' ? '' : nextMode);
    if (nextMode === 'khusus') {
      if (isAllPeriods) {
        set('dari', '');
        set('sampai', '');
      }
      return;
    }
    const nextRange = defaultRangeForMode(nextMode);
    set('dari', nextRange.from);
    set('sampai', nextRange.to);
  };

  const handlePeriodOptionChange = (value: string) => {
    if (value === ALL) {
      set('dari', 'all');
      set('sampai', '');
      return;
    }
    const [nextFrom, nextTo] = value.split('|');
    set('dari', nextFrom ?? '');
    set('sampai', nextTo ?? '');
  };

  const tabs: { key: ReportTab; label: string }[] = [
    { key: 'ringkasan', label: 'Ringkasan' },
    ...(canViewTransactions ? [{ key: 'sumber' as const, label: 'Rincian sumber' }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Financial Reports"
        description="Ringkasan realisasi periode dari transaksi tervalidasi."
        actions={
          canExport ? (
            <div className="print:hidden">
              <ReportExportDialog
                periodLabel={periodLabel}
                filters={filters}
                report={report.data}
              />
            </div>
          ) : null
        }
      />

      <div className="hidden items-center gap-3 rounded-lg border p-4 text-xs print:flex">
        <BrandLogo size="sm" />
        <div>
          <p className="text-sm font-semibold">Laporan Keuangan Arikent ERP</p>
          <p className="text-muted-foreground">Periode: {periodLabel}</p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Bagian laporan keuangan"
        className="flex gap-1 overflow-x-auto border-b border-border pb-2 print:hidden"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                set('bagian', item.key === 'ringkasan' ? '' : item.key);
              }}
              className={cn(
                'min-w-36 shrink-0 rounded-md px-3.5 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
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

      <div className="flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-secondary-foreground">Periode</span>
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Mode periode">
            {PERIOD_MODES.map((item) => {
              const active = mode === item.key;
              return (
                <Button
                  key={item.key}
                  type="button"
                  size="sm"
                  variant={active ? 'secondary' : 'outline'}
                  aria-pressed={active}
                  className={cn(
                    'min-h-8 px-2.5 text-xs',
                    active ? 'border border-transparent font-medium' : 'bg-card',
                  )}
                  onClick={() => {
                    handleModeChange(item.key);
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
          {mode === 'khusus' ? (
            <>
              <div className="flex min-w-0 flex-col gap-1.5 sm:w-44">
                <Label htmlFor="report-date-from">Dari tanggal</Label>
                <Input
                  id="report-date-from"
                  type="date"
                  value={from}
                  className="bg-card"
                  onChange={(event) => {
                    set('dari', event.target.value);
                  }}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5 sm:w-44">
                <Label htmlFor="report-date-to">Sampai tanggal</Label>
                <Input
                  id="report-date-to"
                  type="date"
                  value={to}
                  className="bg-card"
                  onChange={(event) => {
                    set('sampai', event.target.value);
                  }}
                />
              </div>
            </>
          ) : (
            <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:w-72">
              <Label htmlFor="report-period-range">Rentang tanggal</Label>
              <Select value={selectedPeriodValue} onValueChange={handlePeriodOptionChange}>
                <SelectTrigger id="report-period-range" className="min-h-10 w-full bg-card">
                  <SelectValue placeholder={periodLabel} />
                </SelectTrigger>
                <SelectContent>
                  {selectedPeriodValue === '__custom__' ? (
                    <SelectItem value="__custom__">{periodLabel}</SelectItem>
                  ) : null}
                  {periodOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {canViewTransactions ? (
            <div className="flex min-w-0 flex-col gap-1.5 sm:w-44">
              <Label htmlFor="report-category">Kategori</Label>
              <Select
                value={categoryId || ALL}
                onValueChange={(value) => {
                  set('kategori', value === ALL ? '' : value);
                }}
              >
                <SelectTrigger id="report-category" className="min-h-10 w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua</SelectItem>
                  {activeCategories.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {canViewEvents ? (
            <div className="flex min-w-0 flex-col gap-1.5 sm:w-52">
              <Label htmlFor="report-event">Booking/event</Label>
              <Select
                value={eventId || ALL}
                onValueChange={(value) => {
                  set('event', value === ALL ? '' : value);
                }}
              >
                <SelectTrigger id="report-event" className="min-h-10 w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Semua</SelectItem>
                  {eventItems.map((item) => (
                    <SelectItem key={item.eventId} value={item.eventId}>
                      {item.bookingCode} · {item.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
      </div>

      {tab === 'sumber' ? (
        <ReportSourceTab filters={filters} />
      ) : (
        <QueryState query={report}>{(data) => <SummaryTab data={data} />}</QueryState>
      )}
    </>
  );
}

export function ReportPage() {
  return (
    <RequirePermission module="financial_reports">
      <Suspense>
        <ReportContent />
      </Suspense>
    </RequirePermission>
  );
}
