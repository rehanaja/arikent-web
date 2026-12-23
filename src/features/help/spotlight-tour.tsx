'use client';

import { ChevronLeftIcon, ChevronRightIcon, EyeOffIcon, SparklesIcon, XIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';
import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth/session-provider';

import { getTourSteps, type SpotlightTourStep } from './tour-steps';
import { useHelpPreferenceMutation } from './use-help-preference';

const TOUR_SEEN_PREFIX = 'arikent.tour.seen.v1:';

interface SpotlightTourContextValue {
  isOpen: boolean;
  startTour: () => void;
  closeTour: () => void;
}

const SpotlightTourContext = createContext<SpotlightTourContextValue>({
  isOpen: false,
  startTour: () => undefined,
  closeTour: () => undefined,
});

export function useSpotlightTour(): SpotlightTourContextValue {
  return useContext(SpotlightTourContext);
}

function tourStorageKey(userId: string): string {
  return `${TOUR_SEEN_PREFIX}${userId}`;
}

function hasSeenTour(userId: string): boolean {
  try {
    return window.localStorage.getItem(tourStorageKey(userId)) === '1';
  } catch {
    return false;
  }
}

function markTourSeen(userId: string): void {
  try {
    window.localStorage.setItem(tourStorageKey(userId), '1');
  } catch {
    // Abaikan bila localStorage tidak tersedia (mode privat ketat / test env).
  }
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(selectors: readonly string[]): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  for (const selector of selectors) {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return null;
}

function computeTooltipStyle(targetRect: RectBox | null): CSSProperties {
  if (typeof window === 'undefined') {
    return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const cardWidth = Math.min(360, vw - margin * 2);
  const estimatedHeight = 250;

  if (!targetRect) {
    return {
      width: cardWidth,
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  }

  // Jika target sangat besar (mis. area kerja #konten), posisikan kartu terpusat agar tetap nyaman dibaca.
  const isHugeArea = targetRect.width > vw * 0.55 && targetRect.height > vh * 0.45;
  if (isHugeArea) {
    return {
      width: cardWidth,
      top: Math.max(margin, Math.min(vh - estimatedHeight - margin, Math.round(vh * 0.24))),
      left: Math.round((vw - cardWidth) / 2),
    };
  }

  // Jika target adalah sidebar tinggi di kiri Desktop, letakkan kartu di sebelah kanannya.
  const isLeftSidebar =
    targetRect.left < 80 &&
    targetRect.height > vh * 0.5 &&
    vw - (targetRect.left + targetRect.width) > cardWidth + 32;
  if (isLeftSidebar) {
    return {
      width: cardWidth,
      top: Math.max(margin + 48, Math.min(vh - estimatedHeight - margin, 120)),
      left: Math.round(targetRect.left + targetRect.width + 18),
    };
  }

  const gap = 14;
  const centeredLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
  const clampedLeft = Math.max(margin, Math.min(vw - cardWidth - margin, Math.round(centeredLeft)));

  const spaceBelow = vh - (targetRect.top + targetRect.height);
  if (spaceBelow >= estimatedHeight + gap + margin) {
    return {
      width: cardWidth,
      top: Math.round(targetRect.top + targetRect.height + gap),
      left: clampedLeft,
    };
  }

  const spaceAbove = targetRect.top;
  if (spaceAbove >= estimatedHeight + gap + margin) {
    return {
      width: cardWidth,
      bottom: Math.round(vh - targetRect.top + gap),
      left: clampedLeft,
    };
  }

  return {
    width: cardWidth,
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
  };
}

function SpotlightOverlay({
  steps,
  stepIndex,
  onPrev,
  onNext,
  onClose,
  onDisableHelp,
  disablePending,
}: {
  steps: readonly SpotlightTourStep[];
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onDisableHelp: () => void;
  disablePending: boolean;
}) {
  const step = steps[stepIndex];
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  useEffect(() => {
    if (!step) return;

    const measure = () => {
      const el = findVisibleTarget(step.targetSelectors);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const pad = 6;
      setTargetRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: Math.min(window.innerWidth - 8, r.width + pad * 2),
        height: Math.min(window.innerHeight - 8, r.height + pad * 2),
      });
    };

    const el = findVisibleTarget(step.targetSelectors);
    if (el && typeof el.scrollIntoView === 'function') {
      const r = el.getBoundingClientRect();
      const outOfView = r.top < 0 || r.bottom > window.innerHeight;
      if (outOfView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    const rafId = window.requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, onNext, onPrev]);

  if (!step || typeof document === 'undefined') return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;
  const tooltipStyle = computeTooltipStyle(targetRect);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spotlight-tour-title"
      aria-describedby="spotlight-tour-desc"
      className="fixed inset-0 z-[70]"
    >
      {/* Lapisan penangkap klik luar; saat tanpa target, tampilkan backdrop gelap merata */}
      <div
        aria-hidden="true"
        className={
          targetRect ? 'fixed inset-0' : 'fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]'
        }
        onClick={onClose}
      />

      {/* Lubang sorotan (spotlight ring) mengikuti bounding rect target */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl ring-2 ring-primary transition-all duration-200 ease-out"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      ) : null}

      {/* Kartu penjelasan langkah tur */}
      <div
        className="fixed z-[71] rounded-xl border border-border bg-card p-4 text-card-foreground shadow-2xl transition-all duration-200"
        style={tooltipStyle}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
              <SparklesIcon className="size-3.5" aria-hidden="true" />
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-primary uppercase">
              Tur Interaktif · {stepIndex + 1} / {steps.length}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mt-1 -mr-1 size-7 text-muted-foreground"
            aria-label="Tutup tur interaktif"
            onClick={onClose}
          >
            <XIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <h3 id="spotlight-tour-title" className="mt-2 text-sm font-semibold text-foreground">
          {step.title}
        </h3>
        <p id="spotlight-tour-desc" className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {step.description}
        </p>

        {step.tip ? (
          <p className="mt-2 rounded-lg border border-border/70 bg-muted/40 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
            {step.tip}
          </p>
        ) : null}

        {/* Indikator titik progres */}
        <div className="mt-3 flex items-center gap-1" aria-hidden="true">
          {steps.map((item, idx) => (
            <span
              key={item.id}
              className={
                idx === stepIndex
                  ? 'h-1.5 w-5 rounded-full bg-primary transition-all'
                  : 'size-1.5 rounded-full bg-muted-foreground/30'
              }
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs text-muted-foreground"
            onClick={onClose}
          >
            Lewati
          </Button>
          <div className="flex items-center gap-1.5">
            {!isFirst ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={onPrev}
              >
                <ChevronLeftIcon className="mr-1 size-3.5" aria-hidden="true" />
                Sebelumnya
              </Button>
            ) : null}
            <Button type="button" size="sm" className="h-8 text-xs" onClick={onNext}>
              {isLast ? (
                'Selesai'
              ) : (
                <>
                  Lanjut
                  <ChevronRightIcon className="ml-1 size-3.5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
          <span className="text-[11px] text-muted-foreground">
            Bisa diatur ulang kapan saja di Akun Saya.
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            disabled={disablePending}
            onClick={onDisableHelp}
          >
            <EyeOffIcon className="mr-1 size-3" aria-hidden="true" />
            Matikan Help Me
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Provider Interactive Spotlight Tour:
 * - Otomatis berjalan sekali saat pengguna baru membuka Beranda (`/dashboard`) dengan `helpGuideEnabled === true`.
 * - Dapat diputar ulang kapan saja lewat tombol "Mulai Tur Interaktif" di Help Me Drawer, Beranda, atau Akun Saya.
 * - Otomatis nonaktif bila pengguna mematikan fitur Help Me.
 */
export function SpotlightTourProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const toggleHelp = useHelpPreferenceMutation();
  const [isOpen, setIsOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const steps = useMemo(() => getTourSteps(user.role, user.dataScope), [user.role, user.dataScope]);

  const closeTour = useCallback(() => {
    markTourSeen(user.id);
    setIsOpen(false);
  }, [user.id]);

  const startTour = useCallback(() => {
    setStepIndex(0);
    setIsOpen(true);
  }, []);

  const handlePrev = useCallback(() => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      closeTour();
      return;
    }
    setStepIndex((prev) => prev + 1);
  }, [closeTour, stepIndex, steps.length]);

  const handleDisableHelp = useCallback(() => {
    markTourSeen(user.id);
    toggleHelp.mutate(false, {
      onSuccess: () => {
        setIsOpen(false);
      },
    });
  }, [toggleHelp, user.id]);

  // Auto-start sekali untuk pengguna baru di Beranda ketika Help Me aktif.
  useEffect(() => {
    if (!user.helpGuideEnabled || !pathname.startsWith('/dashboard')) return;
    if (hasSeenTour(user.id)) return;

    const timer = window.setTimeout(() => {
      setStepIndex(0);
      setIsOpen(true);
    }, 600);

    return () => {
      window.clearTimeout(timer);
    };
  }, [pathname, user.helpGuideEnabled, user.id]);

  const visible = isOpen && user.helpGuideEnabled;

  const value = useMemo<SpotlightTourContextValue>(
    () => ({
      isOpen: visible,
      startTour,
      closeTour,
    }),
    [closeTour, startTour, visible],
  );

  return (
    <SpotlightTourContext.Provider value={value}>
      {children}
      {visible ? (
        <SpotlightOverlay
          steps={steps}
          stepIndex={stepIndex}
          onPrev={handlePrev}
          onNext={handleNext}
          onClose={closeTour}
          onDisableHelp={handleDisableHelp}
          disablePending={toggleHelp.isPending}
        />
      ) : null}
    </SpotlightTourContext.Provider>
  );
}
