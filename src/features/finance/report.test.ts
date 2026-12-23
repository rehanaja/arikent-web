import { describe, expect, it } from 'vitest';

import { buildXlsxBlob, parseCsv } from './report-export';
import {
  buildPeriodOptions,
  defaultRangeForMode,
  formatPeriodRange,
  formatTransactionKind,
  formatTransactionSource,
  groupLabel,
  shortTransactionRef,
  unvalidatedMeta,
} from './report-period';

describe('report-period', () => {
  const ref = new Date(2026, 6, 15); // 15 Jul 2026

  it('menghitung rentang bawaan harian, mingguan, dan bulanan', () => {
    expect(defaultRangeForMode('harian', ref)).toEqual({
      from: '2026-07-15',
      to: '2026-07-15',
    });
    expect(defaultRangeForMode('mingguan', ref)).toEqual({
      from: '2026-07-13',
      to: '2026-07-19',
    });
    expect(defaultRangeForMode('bulanan', ref)).toEqual({
      from: '2026-07-01',
      to: '2026-07-31',
    });
  });

  it('memformat rentang periode seperti di Figma', () => {
    expect(formatPeriodRange('2026-07-01', '2026-07-31')).toBe('1–31 Jul 2026');
    expect(formatPeriodRange('2026-07-15', '2026-07-15')).toBe('15 Jul 2026');
    expect(formatPeriodRange('2026-06-29', '2026-07-05')).toBe('29 Jun–5 Jul 2026');
    expect(formatPeriodRange()).toBe('Semua periode');
  });

  it('menyediakan pilihan Semua periode dan 12 bulan terakhir untuk mode bulanan', () => {
    const options = buildPeriodOptions('bulanan', ref);
    expect(options).toHaveLength(13);
    expect(options[0]?.value).toBe('__all__');
    expect(options[1]?.label).toBe('1–31 Jul 2026');
  });

  it('memetakan label kelompok, jenis transaksi, sumber, dan referensi singkat', () => {
    expect(groupLabel('klien')).toBe('DP & pelunasan');
    expect(groupLabel('vendor')).toBe('Biaya vendor');
    expect(shortTransactionRef('1234abcd-0000-4000-8000-000000000000')).toBe('TRX-1234AB');
    expect(formatTransactionKind({ kind: 'DP', direction: 'masuk' })).toBe('Pemasukan · DP');
    expect(formatTransactionKind({ kind: 'refund', direction: 'keluar' })).toBe('Refund');
    expect(formatTransactionKind({ kind: 'honor', direction: 'keluar' })).toBe(
      'Pengeluaran · Honor',
    );
    expect(
      formatTransactionSource({
        booking: { id: 'b1', code: 'BK-026' },
        event: { id: 'e1', title: 'Gala Lentera', startsAt: '2026-07-15T10:00:00Z' },
        payee: { id: 'u1', name: 'Sinta Aruna' },
        vendor: null,
        category: null,
        note: null,
      }),
    ).toBe('Gala Lentera · Sinta Aruna');
    expect(unvalidatedMeta('Dicatat', 2, 0)).toBe('2 transaksi · menunggu Owner');
    expect(unvalidatedMeta('Dibatalkan', 1, 0)).toBe('1 transaksi · tidak dihitung');
  });
});

describe('report-export', () => {
  it('mem-parse CSV dengan BOM dan tanda kutip', () => {
    const csv = '\ufeffTanggal,Nominal,Catatan\r\n2026-07-10,32000000,"DP ""Gala, Utama"""\r\n';
    expect(parseCsv(csv)).toEqual([
      ['Tanggal', 'Nominal', 'Catatan'],
      ['2026-07-10', '32000000', 'DP "Gala, Utama"'],
    ]);
  });

  it('menghasilkan berkas XLSX berheader arsip ZIP yang valid', async () => {
    const blob = buildXlsxBlob([
      {
        name: 'Ringkasan',
        rows: [
          ['Metrik', 'Nominal'],
          ['Bruto', 32_000_000],
        ],
      },
      {
        name: 'Rincian Transaksi',
        rows: [
          ['Tanggal', 'Nominal'],
          ['2026-07-10', 32_000_000],
        ],
      },
    ]);
    expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    // Header ZIP local file: PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('xl/workbook.xml');
    expect(decoded).toContain('xl/worksheets/sheet1.xml');
    expect(decoded).toContain('xl/worksheets/sheet2.xml');
    expect(decoded).toContain('32000000');
  });
});
