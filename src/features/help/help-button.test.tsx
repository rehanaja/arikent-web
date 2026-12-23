import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, testSession } from '@/test/render';

import { HelpButton } from './help-button';
import { OnboardingBanner } from './onboarding-banner';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

describe('HelpButton & OnboardingBanner', () => {
  it('tampil secara default saat helpGuideEnabled aktif', () => {
    renderWithProviders(
      <>
        <HelpButton />
        <OnboardingBanner />
      </>,
      { session: testSession([], { role: 'operator', helpGuideEnabled: true }) },
    );

    expect(screen.getByRole('button', { name: /Bantuan halaman ini/i })).toBeInTheDocument();
    expect(screen.getByText(/Panduan cepat Operator/i)).toBeInTheDocument();
  });

  it('tidak tampil saat pengguna menonaktifkan Help Me di Akun Saya', () => {
    renderWithProviders(
      <>
        <HelpButton />
        <OnboardingBanner />
      </>,
      { session: testSession([], { role: 'owner', helpGuideEnabled: false }) },
    );

    expect(screen.queryByRole('button', { name: /Bantuan halaman ini/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Panduan cepat Owner/i)).not.toBeInTheDocument();
  });
});
