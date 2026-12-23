'use client';

import { ChevronDownIcon, ChevronUpIcon, EyeOffIcon, PlayIcon, SparklesIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth/session-provider';

import { getRoleQuickStart } from './help-content';
import { useSpotlightTour } from './spotlight-tour';
import { useHelpPreferenceMutation } from './use-help-preference';

/**
 * Kartu panduan singkat di Beranda untuk pengguna baru.
 * Hanya tampil bila preferensi `helpGuideEnabled` pengguna sedang aktif.
 */
export function OnboardingBanner() {
  const { user } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const toggleHelp = useHelpPreferenceMutation();
  const { startTour } = useSpotlightTour();

  if (!user.helpGuideEnabled) return null;

  const guide = getRoleQuickStart(user.role, user.dataScope);

  return (
    <section
      aria-label="Panduan cepat pengguna baru"
      className="rounded-xl border border-primary/20 bg-primary/5 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <SparklesIcon className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">{guide.heading}</h2>
            <p className="text-xs text-muted-foreground">{guide.subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 bg-background text-xs"
            onClick={startTour}
          >
            <PlayIcon className="mr-1 size-3.5" aria-hidden="true" />
            Mulai Tur Interaktif
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground"
            onClick={() => {
              setCollapsed((prev) => !prev);
            }}
          >
            {collapsed ? (
              <>
                <ChevronDownIcon className="mr-1 size-3.5" aria-hidden="true" />
                Tampilkan
              </>
            ) : (
              <>
                <ChevronUpIcon className="mr-1 size-3.5" aria-hidden="true" />
                Lipat
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground"
            disabled={toggleHelp.isPending}
            onClick={() => {
              toggleHelp.mutate(false);
            }}
          >
            <EyeOffIcon className="mr-1 size-3.5" aria-hidden="true" />
            Matikan Help Me
          </Button>
        </div>
      </div>

      {!collapsed ? (
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">
          {guide.steps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-2 rounded-lg border border-border/70 bg-background/80 p-2.5 text-xs leading-relaxed text-foreground"
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
