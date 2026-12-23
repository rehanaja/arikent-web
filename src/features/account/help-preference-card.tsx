'use client';

import { PlayIcon } from 'lucide-react';

import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useHelpPreferenceMutation, useSpotlightTour } from '@/features/help';
import { useSession } from '@/lib/auth/session-provider';

/**
 * Pengaturan aktif/nonaktif fitur Help Me (Panduan Pengguna Baru) per akun di halaman Akun Saya.
 */
export function HelpPreferenceCard() {
  const { user } = useSession();
  const toggleHelp = useHelpPreferenceMutation();
  const { startTour } = useSpotlightTour();

  return (
    <Section
      title="Panduan Pengguna (Help Me)"
      description="Tampilkan tombol bantuan kontekstual (?) di bilah atas dan panduan langkah cepat sesuai peran."
      actions={
        user.helpGuideEnabled ? (
          <StatusBadge tone="success" label="Aktif" />
        ) : (
          <StatusBadge tone="neutral" label="Nonaktif" />
        )
      }
    >
      <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 p-3">
        <div className="space-y-0.5">
          <Label htmlFor="help-guide-toggle" className="text-sm font-medium text-foreground">
            Aktifkan panduan pengguna baru
          </Label>
          <p className="text-xs text-muted-foreground">
            Default aktif untuk pengguna baru. Tersimpan di akun Anda dan berlaku di semua
            perangkat.
          </p>
        </div>
        <Switch
          id="help-guide-toggle"
          checked={user.helpGuideEnabled}
          disabled={toggleHelp.isPending}
          onCheckedChange={(checked) => {
            toggleHelp.mutate(checked);
          }}
        />
      </div>
      {user.helpGuideEnabled ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-3 py-2.5">
          <p className="text-xs text-muted-foreground">
            Ingin melihat kembali sorotan tombol utama layar satu per satu?
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={startTour}
          >
            <PlayIcon className="mr-1.5 size-3.5" aria-hidden="true" />
            Putar Ulang Tur Interaktif
          </Button>
        </div>
      ) : null}
    </Section>
  );
}
