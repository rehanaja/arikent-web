'use client';

import {
  CircleHelpIcon,
  EyeOffIcon,
  KeyboardIcon,
  PlayIcon,
  SettingsIcon,
  ShieldCheckIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { roleLabel } from '@/lib/auth/roles';
import { useSession } from '@/lib/auth/session-provider';

import { resolvePageHelp } from './help-content';
import { useSpotlightTour } from './spotlight-tour';
import { useHelpPreferenceMutation } from './use-help-preference';

/**
 * Tombol bantuan kontekstual (`?`) di bilah atas.
 * Default aktif untuk pengguna baru; tersembunyi bila pengguna menonaktifkannya di Akun Saya.
 */
export function HelpButton() {
  const { user } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggleHelp = useHelpPreferenceMutation();
  const { startTour } = useSpotlightTour();

  if (!user.helpGuideEnabled) return null;

  const guide = resolvePageHelp(pathname, user.role, user.dataScope);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-tour="help-button"
          aria-label="Bantuan halaman ini (Help Me)"
          title="Help Me — Panduan halaman ini"
          className="size-10 shrink-0 text-muted-foreground hover:text-foreground"
        >
          <CircleHelpIcon className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4 text-left">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{roleLabel(user.role)}</Badge>
            <Badge variant="outline">Help Me</Badge>
          </div>
          <SheetTitle className="mt-1 text-base">{guide.title}</SheetTitle>
          <SheetDescription>{guide.summary}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">Tur Interaktif Layar</p>
              <p className="text-[11px] text-muted-foreground">
                Sorot tombol utama satu per satu di halaman ini.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              className="h-8 shrink-0 text-xs"
              onClick={() => {
                setOpen(false);
                window.setTimeout(() => {
                  startTour();
                }, 150);
              }}
            >
              <PlayIcon className="mr-1 size-3.5" aria-hidden="true" />
              Mulai Tur
            </Button>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Langkah cepat di halaman ini
            </h3>
            <ol className="space-y-2.5">
              {guide.steps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-sm text-foreground"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <ShieldCheckIcon className="size-3.5" aria-hidden="true" />
              Aturan penting
            </h3>
            <ul className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
              {guide.rules.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <span aria-hidden="true">•</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <KeyboardIcon className="size-3.5" aria-hidden="true" />
              Pintasan cepat
            </p>
            <p>
              Tekan{' '}
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
                Ctrl+K
              </kbd>{' '}
              (atau ketuk ikon kaca pembesar di HP) untuk mencari menu dan data lintas modul secara
              cepat.
            </p>
          </section>
        </div>

        <SheetFooter className="flex-col gap-2 border-t border-border pt-3 sm:flex-col">
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              onClick={() => {
                setOpen(false);
              }}
            >
              <Link href="/akun">
                <SettingsIcon className="mr-1.5 size-3.5" aria-hidden="true" />
                Pengaturan Akun
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={toggleHelp.isPending}
              onClick={() => {
                toggleHelp.mutate(false, {
                  onSuccess: () => {
                    setOpen(false);
                  },
                });
              }}
            >
              <EyeOffIcon className="mr-1.5 size-3.5" aria-hidden="true" />
              Matikan Help Me
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Anda dapat mengaktifkan atau menonaktifkan panduan ini kapan saja di menu Akun Saya.
          </p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
