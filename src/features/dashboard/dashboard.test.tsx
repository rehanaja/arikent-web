import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { renderWithProviders, testSession } from '@/test/render';
import { server } from '@/test/server';

import { DashboardPage } from '.';

const OWNER = [
  'dashboard:V',
  'inquiry:V',
  'inquiry:C',
  'payment_tracking:V',
  'payment_tracking:A',
  'financial_reports:V',
  'event_operations:V',
];

const payload = {
  unreadNotifications: 2,
  upcomingEventCount: 4,
  upcomingEvents: [
    {
      id: 'e1',
      title: 'Gala Lentera',
      startsAt: '2026-07-18T08:00:00.000Z',
      timezone: 'Asia/Jakarta',
      location: 'Aula Nusa',
      status: 'Preparing',
      team: ['Ojan'],
    },
  ],
  upcomingBookingCount: 3,
  upcomingBookings: [
    {
      id: 'b1',
      code: 'BK-026',
      clientName: 'Nara Putri',
      startsAt: '2026-07-18T08:00:00.000Z',
      timezone: 'Asia/Jakarta',
      location: 'Aula Nusa',
      status: 'Confirmed',
    },
  ],
  scheduleConflicts: { hard: 2, potential: 3 },
  pendingValidation: 3,
  actionItems: [
    { kind: 'dp_verification', count: 2 },
    { kind: 'potential_conflict', count: 3 },
    { kind: 'issue_reported', count: 1 },
  ],
  resourceCapacity: [
    {
      kind: 'asset',
      name: 'Set sound 1',
      nextStartsAt: '2026-07-18T08:00:00.000Z',
    },
    { kind: 'operator', name: 'Ojan', nextStartsAt: null },
  ],
  finance: {
    grossIncome: 32_000_000,
    refunds: 1_000_000,
    operatingExpense: 9_000_000,
    net: 22_000_000,
    groups: [],
    unvalidated: [{ status: 'Dicatat', count: 3, amount: 3_000_000 }],
  },
};

describe('Beranda', () => {
  it('menampilkan kartu Owner sesuai data API', async () => {
    server.use(http.get('*/api/v1/dashboard', () => HttpResponse.json(payload)));

    renderWithProviders(<DashboardPage />, { session: testSession(OWNER) });

    expect(await screen.findByText('Perlu tindakan Anda')).toBeInTheDocument();
    expect(screen.getByText('Verifikasi DP inquiry')).toBeInTheDocument();
    expect(screen.getByText(/Dana dan kesesuaian kebijakan DP · 2 menunggu/)).toBeInTheDocument();
    expect(screen.getByText('Potential conflict perlu tindak lanjut')).toBeInTheDocument();
    expect(screen.getByText('Hard & potential conflict')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Interval berikutnya · 18 Jul · 15.00')).toBeInTheDocument();
    expect(screen.getByText('Penugasan berikutnya · belum ada jadwal')).toBeInTheDocument();
    expect(screen.getByText('Kendala operasional dilaporkan')).toBeInTheDocument();
    expect(screen.getByText('Konflik jadwal')).toBeInTheDocument();
    expect(screen.getByText('Set sound 1')).toBeInTheDocument();
    expect(screen.getAllByText(/Rp\s32 jt/)).toHaveLength(1);
    expect(screen.getByText(/Belum tervalidasi: 3 transaksi/)).toBeInTheDocument();
    expect(screen.getByText('BK-026 · Nara Putri')).toBeInTheDocument();
    expect(screen.getByText(/Gala Lentera · Aula Nusa/)).toBeInTheDocument();
    expect(screen.getByText(/Tim Ojan/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buat inquiry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Verifikasi DP/transaksi' })).toHaveAttribute(
      'href',
      '/down-payments',
    );
  });

  it('menyembunyikan kartu yang datanya tidak dikirim server', async () => {
    server.use(http.get('*/api/v1/dashboard', () => HttpResponse.json({ unreadNotifications: 0 })));

    renderWithProviders(<DashboardPage />, { session: testSession(['dashboard:V']) });

    expect(await screen.findByText('Beranda')).toBeInTheDocument();
    expect(screen.queryByText('Ringkasan lainnya')).not.toBeInTheDocument();
    expect(screen.queryByText('Inquiry')).not.toBeInTheDocument();
    expect(screen.queryByText('Perlu tindakan Anda')).not.toBeInTheDocument();
    expect(screen.queryByText('Konflik jadwal')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Buat inquiry' })).not.toBeInTheDocument();
  });
});
