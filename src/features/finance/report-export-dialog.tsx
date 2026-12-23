'use client';

import { InfoIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { type FinancialReport, type ReportFilterParams, reportExportUrl } from './api';
import { downloadFinancialXlsx, type ExportFormat } from './report-export';

interface ReportExportDialogProps {
  periodLabel: string;
  filters: ReportFilterParams;
  report?: FinancialReport;
}

/** Dialog "Export laporan" sesuai Figma 115:8999 (PDF cetak, XLSX olah data, CSV teraudit). */
export function ReportExportDialog({ periodLabel, filters, report }: ReportExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('PDF');
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (format === 'PDF') {
      setOpen(false);
      window.setTimeout(() => {
        window.print();
      }, 150);
      return;
    }
    if (format === 'CSV') {
      const anchor = document.createElement('a');
      anchor.href = reportExportUrl(filters);
      anchor.download = 'laporan-keuangan.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      toast.success('Laporan CSV mulai diunduh.');
      setOpen(false);
      return;
    }
    setBusy(true);
    try {
      await downloadFinancialXlsx(filters, report);
      toast.success('Laporan XLSX berhasil diunduh.');
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengekspor laporan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" className="min-h-10 px-4">
          Export
        </Button>
      </DialogTrigger>
      <DialogContent className="gap-4 p-6 sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="text-xl leading-7 font-semibold">Export laporan</DialogTitle>
          <DialogDescription className="sr-only">
            Pilih format ekspor laporan keuangan untuk periode terpilih.
          </DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-[110px_1fr] items-baseline gap-x-3 gap-y-3 text-sm">
          <dt className="text-xs text-muted-foreground">Periode</dt>
          <dd className="text-foreground">{periodLabel}</dd>

          <dt className="text-xs text-muted-foreground">Data</dt>
          <dd className="text-foreground">Ringkasan + rincian tervalidasi</dd>

          <dt className="text-xs text-muted-foreground">Scope</dt>
          <dd className="text-foreground">Field yang boleh Anda lihat</dd>
        </dl>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-export-format">Format</Label>
          <Select
            value={format}
            onValueChange={(value) => {
              setFormat(value as ExportFormat);
            }}
          >
            <SelectTrigger id="report-export-format" className="min-h-10 w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PDF">PDF</SelectItem>
              <SelectItem value="XLSX">XLSX</SelectItem>
              <SelectItem value="CSV">CSV</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs leading-4 text-muted-foreground">
            PDF (siap baca/cetak) · XLSX (olah data) · CSV (tambahan)
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-md bg-info p-3 text-xs leading-4 text-info-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Export memerlukan hak Export dan View pada data/field yang sama. Aktivitas export
            dicatat di audit dan data sensitif tanpa kewenangan dikeluarkan dari hasil.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            disabled={busy}
            onClick={() => {
              setOpen(false);
            }}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="default"
            className="min-h-10"
            disabled={busy}
            aria-busy={busy}
            onClick={() => {
              void handleExport();
            }}
          >
            {busy ? 'Menyiapkan…' : 'Export'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
