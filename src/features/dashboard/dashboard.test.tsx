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

  it('memakai susunan Admin Client & Vendor', async () => {
    server.use(
      http.get('*/api/v1/dashboard', () =>
        HttpResponse.json({
          unreadNotifications: 1,
          followUpInquiryCount: 2,
          followUpInquiries: [
            {
              id: 'i1',
              code: 'INQ-026',
              clientName: 'Nara Putri',
              status: 'Baru',
              dpStatus: null,
              requestedDate: '2026-07-18',
              requestedLocation: 'Aula Nusa',
            },
            {
              id: 'i2',
              code: 'INQ-028',
              clientName: 'Raka Wisesa',
              status: 'Menunggu DP',
              dpStatus: 'Tervalidasi',
              requestedDate: null,
              requestedLocation: null,
            },
          ],
          dpAwaitingVerification: 4,
          dpNeedingCorrection: 1,
          dpCorrections: [
            {
              id: 't1',
              inquiryCode: 'INQ-027',
              clientName: 'Studio Rona',
              reason: 'Nominal kurang',
            },
          ],
          outstandingInvoices: {
            count: 3,
            amount: 14_000_000,
            items: [
              {
                id: 'v1',
                code: 'INV-026',
                bookingCode: 'BK-026',
                versionNo: 2,
                remaining: 8_000_000,
                paymentStatus: 'Unpaid',
              },
            ],
          },
          upcomingBookings: [],
        }),
      ),
    );
    const session = testSession(
      [
        'inquiry:V',
        'inquiry:C',
        'inquiry:E',
        'payment_tracking:V',
        'payment_tracking:C',
        'booking:V',
        'booking:C',
        'booking:convert',
        'invoice:V',
      ],
      { role: 'admin_client_vendor' },
    );

    renderWithProviders(<DashboardPage />, { session });

    expect(await screen.findByText('Inquiry perlu tindak lanjut')).toBeInTheDocument();
    expect(screen.getByText('INQ-026 · Nara Putri')).toBeInTheDocument();
    expect(screen.getByText('Kebutuhan event · 18 Jul 2026 · Aula Nusa')).toBeInTheDocument();
    expect(screen.getByText('DP terverifikasi Owner · siap konversi')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Konversi' })).toHaveAttribute('href', '/inquiries/i2');
    expect(screen.getByText('Nominal kurang')).toBeInTheDocument();
    expect(screen.getByText(/V2 · Sisa Rp\s8\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText('Unpaid')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tambah inquiry' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catat DP/pembayaran' })).toBeInTheDocument();
    expect(screen.queryByText('Konflik jadwal')).not.toBeInTheDocument();
  });

  it('memakai susunan Operator (Tugas berikutnya, Jadwal Saya, Kesiapan tugas, Notifikasi tugas)', async () => {
    server.use(
      http.get('*/api/v1/dashboard', () =>
        HttpResponse.json({
          unreadNotifications: 1,
          upcomingEventCount: 1,
          upcomingEvents: [
            {
              id: 'e1',
              title: 'Gala Lentera',
              startsAt: '2026-07-18T08:00:00.000Z',
              timezone: 'Asia/Jakarta',
              location: 'Aula Nusa',
              status: 'Scheduled',
              team: [],
            },
          ],
        }),
      ),
      http.get('*/api/v1/allocations', () =>
        HttpResponse.json({
          items: [
            {
              id: 'a1',
              resourceType: 'operator',
              resourceId: 'op1',
              resourceName: 'Ojan',
              event: {
                bookingEventId: 'e1',
                bookingId: 'b1',
                bookingCode: 'BK-026',
                title: 'Gala Lentera',
                startsAt: '2026-07-18T08:00:00.000Z',
                endsAt: '2026-07-18T14:00:00.000Z',
                timezone: 'Asia/Jakarta',
                location: 'Aula Nusa',
                status: 'Scheduled',
              },
              segments: [
                {
                  kind: 'persiapan',
                  start: '2026-07-18T08:00:00.000Z',
                  end: '2026-07-18T09:00:00.000Z',
                },
                {
                  kind: 'bongkar',
                  start: '2026-07-18T14:00:00.000Z',
                  end: '2026-07-18T16:00:00.000Z',
                },
              ],
              incomplete: false,
              overrideReason: null,
              releasedAt: null,
              createdAt: '2026-07-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        }),
      ),
      http.get('*/api/v1/events/e1', () =>
        HttpResponse.json({
          eventId: 'e1',
          bookingId: 'b1',
          bookingCode: 'BK-026',
          title: 'Gala Lentera',
          startsAt: '2026-07-18T08:00:00.000Z',
          endsAt: '2026-07-18T14:00:00.000Z',
          timezone: 'Asia/Jakarta',
          location: 'Aula Nusa',
          status: 'Scheduled',
          openIssues: 0,
          operations: {
            loadingAt: '2026-07-18T08:00:00.000Z',
            technicalRundown: '16.00 cek suara · 19.00 tampil',
            musicFormat: 'Kuartet',
            technicalNeeds: '2 speaker aktif',
            contactName: 'Lusi',
            contactPhone: '081234567890',
            operatorsNeeded: 1,
            talentCrewNeeded: 2,
            actualStartAt: null,
            actualEndAt: null,
            teardownDoneAt: null,
          },
          team: [
            {
              allocationId: 'a1',
              resourceType: 'operator',
              resourceName: 'Ojan',
              assignmentStatus: 'Assigned',
            },
          ],
          checklist: [
            { id: 'c1', label: 'Set sound dimuat', done: true, doneByName: 'Lusi', doneAt: null },
          ],
          requirements: [],
          nextStatus: 'Preparing',
        }),
      ),
      http.get('*/api/v1/events/e1/notes', () => HttpResponse.json([])),
      http.get('*/api/v1/notifications', () =>
        HttpResponse.json({
          items: [
            {
              id: 'n1',
              title: 'Penugasan baru',
              body: 'Gala Lentera',
              readAt: null,
              createdAt: '2026-07-16T02:15:00.000Z',
            },
          ],
          meta: { page: 1, limit: 3, total: 1, totalPages: 1 },
        }),
      ),
    );
    const session = testSession(
      [
        'dashboard:V',
        'scheduling:V',
        'event_operations:V',
        'event_operations:C',
        'event_operations:E',
        'notifications:V',
      ],
      { role: 'operator' },
    );

    renderWithProviders(<DashboardPage />, { session });

    expect(await screen.findByText('Tugas berikutnya')).toBeInTheDocument();
    expect(screen.getByText('Ringkasan tugas Anda sendiri.')).toBeInTheDocument();
    expect(await screen.findByText('Gala Lentera')).toBeInTheDocument();
    expect(screen.getByText('Penugasan · Assigned')).toBeInTheDocument();
    expect(screen.getByText('16.00 cek suara · 19.00 tampil')).toBeInTheDocument();
    expect(screen.getByText('Kesiapan tugas')).toBeInTheDocument();
    expect(screen.getByText('Notifikasi tugas')).toBeInTheDocument();
    expect(screen.getByText('Penugasan baru')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Perbarui status penugasan' })).toBeInTheDocument();
  });

  it('memakai susunan Admin Talent & Sound (Konflik & hold, Kapasitas, Kesiapan, Kendala, Rekap)', async () => {
    server.use(
      http.get('*/api/v1/dashboard', () =>
        HttpResponse.json({
          unreadNotifications: 2,
          upcomingEventCount: 2,
          upcomingEvents: [
            {
              id: 'e1',
              title: 'Gala Lentera',
              startsAt: '2026-07-18T08:00:00.000Z',
              timezone: 'Asia/Jakarta',
              location: 'Aula Nusa',
              status: 'Preparing',
              team: [],
            },
          ],
          scheduleConflicts: { hard: 1, potential: 1 },
          openIssues: 1,
          resourceCapacity: [
            { kind: 'asset', name: 'Set sound 1', nextStartsAt: '2026-07-18T08:00:00.000Z' },
            { kind: 'operator', name: 'Ojan', nextStartsAt: null },
          ],
        }),
      ),
      http.get('*/api/v1/allocations', () =>
        HttpResponse.json({
          items: [
            {
              id: 'a1',
              resourceType: 'asset',
              resourceId: 'as1',
              resourceName: 'Set sound 1',
              event: {
                bookingEventId: 'e1',
                bookingId: 'b1',
                bookingCode: 'BK-026',
                title: 'Gala Lentera',
                startsAt: '2026-07-18T08:00:00.000Z',
                endsAt: '2026-07-18T14:00:00.000Z',
                timezone: 'Asia/Jakarta',
                location: 'Aula Nusa',
                status: 'Preparing',
              },
              segments: [],
              incomplete: true,
              overrideReason: null,
              releasedAt: null,
              createdAt: '2026-07-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
        }),
      ),
      http.get('*/api/v1/schedule-holds', () =>
        HttpResponse.json({
          items: [
            {
              id: 'h1',
              inquiryId: 'i1',
              inquiryCode: 'INQ-026',
              resourceType: 'asset',
              resourceId: 'as1',
              resourceName: 'Set sound 2',
              startsAt: '2026-07-22T08:00:00.000Z',
              endsAt: '2026-07-22T14:00:00.000Z',
              expiresAt: '2026-07-15T12:00:00.000Z',
              reason: 'Menunggu DP',
              status: 'Aktif',
              overlappingAllocations: 0,
              overlappingHolds: 0,
              createdAt: '2026-07-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
      ),
      http.get('*/api/v1/issues', () =>
        HttpResponse.json({
          items: [
            {
              id: 'is1',
              eventId: 'e1',
              eventTitle: 'Gala Lentera',
              title: 'Kanal mic 2 mati',
              description: 'Perlu cadangan mic',
              statusBefore: 'Preparing',
              hasAttachment: false,
              reportedByName: 'Ojan',
              createdAt: '2026-07-16T02:15:00.000Z',
              resolvedAt: null,
              resolvedByName: null,
              resolution: null,
            },
          ],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        }),
      ),
      http.get('*/api/v1/honor-recap', () =>
        HttpResponse.json({
          items: [
            {
              event: {
                id: 'e1',
                title: 'Gala Lentera',
                startsAt: '2026-07-18T08:00:00.000Z',
                timezone: 'Asia/Jakarta',
                status: 'Preparing',
              },
              booking: { id: 'b1', code: 'BK-026' },
              honor: 12_000_000,
              vendor: 4_000_000,
              operasional: 8_000_000,
              total: 24_000_000,
              validatedTotal: 0,
              unvalidatedCount: 3,
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
        }),
      ),
    );
    const session = testSession(
      [
        'dashboard:V',
        'scheduling:V',
        'scheduling:C',
        'event_operations:V',
        'income_expenses:V',
        'income_expenses:C',
        'honor_event_cost:V',
        'honor_event_cost:C',
      ],
      { role: 'admin_talent_sound' },
    );

    renderWithProviders(<DashboardPage />, { session });

    expect(await screen.findByText('Konflik & hold')).toBeInTheDocument();
    expect(screen.getByText('Resource belum lengkap')).toBeInTheDocument();
    expect(screen.getByText('Kesiapan event')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kendala lapangan' })).toBeInTheDocument();
    expect(screen.getByText('Rekap honor & biaya event — dalam scope')).toBeInTheDocument();
    expect(await screen.findByText(/Rp\s12\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s4\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText(/Rp\s8\.000\.000/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Catat honor/biaya event' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Susun assignment/hold' })).toBeInTheDocument();
    expect(await screen.findByText('Gala Lentera · Kanal mic 2 mati')).toBeInTheDocument();
    expect(screen.getByText('Schedule Hold · Set sound 2')).toBeInTheDocument();
  });

  it('memakai susunan Admin Marketing (Kalender konten, Ide konten, Campaign, Paket & promo)', async () => {
    server.use(
      http.get('*/api/v1/dashboard', () =>
        HttpResponse.json({
          unreadNotifications: 1,
          marketing: { activeCampaigns: 2, contentsThisWeek: 4 },
        }),
      ),
      http.get('*/api/v1/content-calendar', () =>
        HttpResponse.json({ contents: [], activities: [] }),
      ),
      http.get('*/api/v1/content-ideas', () =>
        HttpResponse.json({
          items: [
            {
              id: 'id1',
              title: 'Tur panggung 30 detik',
              campaign: { id: 'c1', name: 'Nada Pertengahan Tahun' },
              package: { id: 'p1', name: 'Paket Harmoni' },
              materialUrl: null,
              notes: 'Cuplikan cek suara',
              createdAt: '2026-07-01T00:00:00.000Z',
              updatedAt: '2026-07-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 3, total: 5, totalPages: 2 },
        }),
      ),
      http.get('*/api/v1/campaigns', () =>
        HttpResponse.json({
          items: [
            {
              id: 'c1',
              name: 'Nada Pertengahan Tahun',
              objective: 'Kenalkan Paket Harmoni',
              startDate: '2026-07-01',
              endDate: '2026-07-31',
              packages: [{ id: 'p1', name: 'Paket Harmoni' }],
              materials: [],
              notes: null,
              createdAt: '2026-07-01T00:00:00.000Z',
              updatedAt: '2026-07-01T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 3, total: 2, totalPages: 1 },
        }),
      ),
      http.get('*/api/v1/promo-activities', () =>
        HttpResponse.json({
          items: [],
          meta: { page: 1, limit: 3, total: 0, totalPages: 0 },
        }),
      ),
      http.get('*/api/v1/packages', () =>
        HttpResponse.json({
          items: [
            {
              id: 'p1',
              code: 'PKT-001',
              name: 'Paket Harmoni',
              isPublic: true,
              archivedAt: null,
              currentVersion: {
                id: 'v1',
                versionNo: 1,
                publicPrice: 10_000_000,
                effectiveFrom: '2026-07-01T00:00:00.000Z',
              },
            },
          ],
          meta: { page: 1, limit: 3, total: 3, totalPages: 1 },
        }),
      ),
    );
    const session = testSession(
      [
        'dashboard:V',
        'packages:V',
        'packages:view_price',
        'marketing:V',
        'marketing:C',
        'marketing:E',
        'marketing:D',
      ],
      { role: 'admin_marketing' },
    );

    renderWithProviders(<DashboardPage />, { session });

    expect(await screen.findByText('Kalender konten')).toBeInTheDocument();
    expect(screen.getByText('Campaign & aktivitas promosi')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ide konten' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paket & promo' })).toBeInTheDocument();
    expect(await screen.findByText('Tur panggung 30 detik')).toBeInTheDocument();
    expect(await screen.findByText('Nada Pertengahan Tahun')).toBeInTheDocument();
    expect(await screen.findByText('Paket Harmoni')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buat campaign' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jadwalkan konten' })).toBeInTheDocument();
  });

  it('menyembunyikan kartu dan aksi saat hak dicabut dari role', async () => {
    server.use(
      http.get('*/api/v1/dashboard', () =>
        HttpResponse.json({
          unreadNotifications: 0,
        }),
      ),
    );
    const session = testSession(['dashboard:V'], { role: 'operator' });

    renderWithProviders(<DashboardPage />, { session });

    expect(await screen.findByText('Ringkasan tugas Anda sendiri.')).toBeInTheDocument();
    expect(screen.queryByText('Tugas berikutnya')).not.toBeInTheDocument();
    expect(screen.queryByText('Jadwal Saya')).not.toBeInTheDocument();
    expect(screen.queryByText('Notifikasi tugas')).not.toBeInTheDocument();
  });
});
