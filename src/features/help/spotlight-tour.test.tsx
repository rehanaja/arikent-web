import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders, testSession } from '@/test/render';

import { OnboardingBanner } from './onboarding-banner';
import { SpotlightTourProvider } from './spotlight-tour';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

describe('SpotlightTourProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('dapat dijalankan manual lewat tombol Mulai Tur Interaktif dan bernavigasi antar langkah', () => {
    window.localStorage.setItem('arikent.tour.seen.v1:u1', '1');

    renderWithProviders(
      <SpotlightTourProvider>
        <div data-tour="sidebar-nav">Sidebar</div>
        <main id="konten">
          <OnboardingBanner />
        </main>
      </SpotlightTourProvider>,
      { session: testSession([], { role: 'operator', helpGuideEnabled: true }) },
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mulai Tur Interaktif/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Tur Interaktif · 1 \/ 6/i)).toBeInTheDocument();
    expect(screen.getByText(/Menu Navigasi Operator/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Lanjut/i }));
    expect(screen.getByText(/Tur Interaktif · 2 \/ 6/i)).toBeInTheDocument();
    expect(screen.getByText(/Area Kerja Lapangan/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sebelumnya/i }));
    expect(screen.getByText(/Tur Interaktif · 1 \/ 6/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Lewati/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tidak tampil bila pengguna menonaktifkan Help Me', () => {
    renderWithProviders(
      <SpotlightTourProvider>
        <OnboardingBanner />
      </SpotlightTourProvider>,
      { session: testSession([], { role: 'owner', helpGuideEnabled: false }) },
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mulai Tur Interaktif/i })).not.toBeInTheDocument();
  });
});
