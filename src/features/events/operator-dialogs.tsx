'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CameraIcon, InfoIcon, UploadIcon } from 'lucide-react';
import { type ReactNode, useId, useRef, useState } from 'react';
import { toast } from 'sonner';

import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { StatusBadge, type StatusTone } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { Allocation } from '@/features/scheduling/api';
import { formatClock } from '@/lib/format';
import { buildGoogleMapsNavigationUrl } from '@/lib/maps';

import {
  addNote,
  advanceAssignment,
  ASSIGNMENT_STATUSES,
  type AssignmentStatus,
  changeStatus,
  type EventDetail,
  eventKeys,
  FLOW_STATUSES,
  issueKeys,
  reportIssue,
} from './api';

const ASSIGNMENT_TONES: Record<AssignmentStatus, StatusTone> = {
  Assigned: 'info',
  'On the Way': 'info',
  'On Site': 'info',
  Working: 'warning',
  Completed: 'neutral',
};

/** Rentang waktu persiapan hingga bongkar dari segmen alokasi (fallback: jadwal acara). */
export function intervalRange(
  allocation: Pick<Allocation, 'segments'> | undefined,
  fallbackStart: string,
  fallbackEnd: string,
): string {
  const starts = (allocation?.segments ?? [])
    .map((segment) => segment.start)
    .filter((value): value is string => Boolean(value))
    .sort();
  const ends = (allocation?.segments ?? [])
    .map((segment) => segment.end)
    .filter((value): value is string => Boolean(value))
    .sort();
  const start = starts[0] ?? fallbackStart;
  const end = ends.at(-1) ?? fallbackEnd;
  return `${formatClock(start)}–${formatClock(end)} WIB`;
}

/** Pill alur status penugasan operator (Figma 112:6786 & 112:8316). */
export function AssignmentStatusPills({ current }: { current: AssignmentStatus }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ASSIGNMENT_STATUSES.map((status) => (
        <StatusBadge
          key={status}
          tone={ASSIGNMENT_TONES[status]}
          label={status === current ? `${status} · saat ini` : status}
        />
      ))}
    </div>
  );
}

/** Modal "Perbarui status penugasan" (Figma 112:8316) — foto bukti wajib sebelum Simpan aktif. */
export function AssignmentStatusDialog({
  allocationId,
  currentStatus,
  location,
  locationMapUrl,
  trigger,
}: {
  allocationId: string;
  currentStatus: AssignmentStatus;
  location?: string | null;
  locationMapUrl?: string | null;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const noteId = useId();
  const queryClient = useQueryClient();

  const currentIndex = ASSIGNMENT_STATUSES.indexOf(currentStatus);
  const nextStatus = ASSIGNMENT_STATUSES[currentIndex + 1];

  const reset = () => {
    setPhoto(null);
    setNote('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = useMutation({
    mutationFn: () => {
      if (!nextStatus || !photo) throw new Error('Foto bukti wajib diambil.');
      const trimmed = note.trim();
      return advanceAssignment(allocationId, {
        status: nextStatus,
        photo,
        ...(trimmed ? { note: trimmed } : {}),
      });
    },
    onSuccess: async () => {
      const nav =
        nextStatus === 'On the Way' ? buildGoogleMapsNavigationUrl(locationMapUrl, location) : null;
      if (nav) {
        toast.success('Status penugasan diperbarui ke On the Way', {
          description: 'Siap berangkat? Buka rute Google Maps menuju lokasi acara.',
          action: {
            label: 'Arahkan Saya',
            onClick: () => {
              window.open(nav.href, '_blank', 'noopener,noreferrer');
            },
          },
          duration: 8000,
        });
      } else {
        toast.success(`Status penugasan diperbarui ke ${nextStatus ?? ''}`);
      }
      reset();
      setOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  if (!nextStatus) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Perbarui status penugasan</DialogTitle>
          <DialogDescription className="sr-only">
            Perbarui status penugasan Anda dengan melampirkan foto bukti wajib.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <AssignmentStatusPills current={currentStatus} />

          <div className="flex flex-col gap-1.5">
            <Label>Status tujuan</Label>
            <Select value={nextStatus} disabled>
              <SelectTrigger className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={nextStatus}>{nextStatus}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Hanya langkah berikutnya untuk penugasan Anda sendiri
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Foto bukti (wajib)</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="sr-only"
              onChange={(event) => {
                setPhoto(event.target.files?.[0] ?? null);
              }}
            />
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-input bg-card/70 px-4 py-6 text-center">
              <div
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-warning text-warning-foreground"
              >
                <CameraIcon className="size-5" />
              </div>
              <p className="text-sm font-medium">
                {photo ? photo.name : 'Ambil foto saat pembaruan status'}
              </p>
              <p className="text-xs text-muted-foreground">
                Foto disimpan sebagai lampiran operasional penugasan beserta waktu dan nama Anda
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-1 bg-card"
                onClick={() => {
                  fileRef.current?.click();
                }}
              >
                <CameraIcon className="size-4" aria-hidden="true" />
                {photo ? 'Ganti foto' : 'Ambil foto'}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={noteId}>Catatan (opsional)</Label>
            <Textarea
              id={noteId}
              rows={3}
              maxLength={300}
              placeholder="Keterangan singkat"
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
              }}
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
            <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Tombol Simpan aktif setelah foto diambil. Pembaruan tidak mengubah status event. Admin
              Talent &amp; Sound atau Owner dapat mengoreksi; koreksi ditambahkan sebagai entri baru
              tanpa menghapus foto atau status lama.
            </p>
          </div>
          {nextStatus === 'On the Way' && buildGoogleMapsNavigationUrl(locationMapUrl, location) ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">
                Butuh petunjuk arah menuju lokasi acara?
              </span>
              <NavigateMapsButton locationMapUrl={locationMapUrl} location={location} size="xs" />
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                setOpen(false);
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={!photo || save.isPending}
              onClick={() => {
                save.mutate();
              }}
            >
              {save.isPending ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Modal "Update status operasional" (Figma 112:7167). */
export function OperatorEventStatusDialog({
  event,
  trigger,
}: {
  event: EventDetail;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const noteId = useId();
  const queryClient = useQueryClient();

  const next = FLOW_STATUSES.find((status) => status === event.nextStatus);

  const save = useMutation({
    mutationFn: () => {
      if (!next) throw new Error('Tidak ada transisi status berikutnya.');
      const trimmed = note.trim();
      return changeStatus(event.eventId, {
        status: next,
        ...(trimmed ? { note: trimmed } : {}),
      });
    },
    onSuccess: async () => {
      toast.success(`Status acara diperbarui menjadi ${next ?? ''}`);
      setNote('');
      setOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['allocations'] }),
      ]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  if (!next) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setNote('');
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Update status operasional</DialogTitle>
          <DialogDescription className="sr-only">
            Perbarui status operasional event ke langkah valid berikutnya.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
            <dt className="text-muted-foreground">Status saat ini</dt>
            <dd className="font-medium">{event.status}</dd>
            <dt className="text-muted-foreground">Event</dt>
            <dd className="font-medium">{event.title}</dd>
          </dl>

          <div className="flex flex-col gap-1.5">
            <Label>Status tujuan</Label>
            <Select value={next} disabled>
              <SelectTrigger className="w-full bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={next}>{next}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Hanya transisi yang valid dari status saat ini
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={noteId}>Catatan (opsional)</Label>
            <Textarea
              id={noteId}
              rows={3}
              maxLength={300}
              placeholder="Tambahkan catatan"
              value={note}
              onChange={(eventChange) => {
                setNote(eventChange.target.value);
              }}
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
            <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Pilih Completed hanya setelah event benar-benar selesai, bukan hanya sesi tampil.
              Event Completed atau Cancelled tidak dapat dibuka kembali oleh operator.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                setOpen(false);
              }}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={save.isPending}
              onClick={() => {
                save.mutate();
              }}
            >
              {save.isPending ? 'Menyimpan…' : 'Simpan status'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Drawer kanan "Laporkan kendala" (Figma 112:7527). */
export function ReportIssueSheet({ eventId, trigger }: { eventId: string; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descId = useId();
  const queryClient = useQueryClient();

  const reset = () => {
    setTitle('');
    setDescription('');
    setAttachment(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const save = useMutation({
    mutationFn: () =>
      reportIssue(eventId, {
        title: title.trim(),
        description: description.trim(),
        ...(attachment ? { attachment } : {}),
      }),
    onSuccess: async () => {
      toast.success('Kendala berhasil dilaporkan');
      reset();
      setOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: issueKeys.all }),
        queryClient.invalidateQueries({ queryKey: eventKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const canSubmit = title.trim().length > 0 && description.trim().length > 0 && !save.isPending;

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) reset();
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full p-0 sm:max-w-md">
        <div className="flex h-full flex-col">
          <div className="border-b border-border px-5 py-4 pr-12">
            <SheetTitle className="text-lg font-semibold">Laporkan kendala</SheetTitle>
            <SheetDescription className="sr-only">
              Laporkan kendala operasional di lapangan untuk event ini.
            </SheetDescription>
          </div>

          <form
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) save.mutate();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={titleId}>Judul kendala</Label>
              <Input
                id={titleId}
                maxLength={150}
                placeholder="Ringkas kendala"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={descId}>Deskripsi</Label>
              <Textarea
                id={descId}
                rows={4}
                maxLength={2000}
                placeholder="Uraikan kendala di lapangan"
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Lampiran (opsional)</Label>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="sr-only"
                onChange={(event) => {
                  setAttachment(event.target.files?.[0] ?? null);
                }}
              />
              <button
                type="button"
                onClick={() => {
                  fileRef.current?.click();
                }}
                className="flex items-center gap-3 rounded-xl border border-dashed border-input bg-card/60 px-4 py-3 text-left transition-colors hover:bg-card"
              >
                <UploadIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {attachment ? attachment.name : 'Lampiran (opsional)'}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Seret berkas atau pilih dari perangkat
                  </span>
                </span>
              </button>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Status saat ini disimpan, lalu event menjadi Issue Reported. Admin Talent &amp;
                Sound/Owner menindaklanjuti; Anda tidak menugaskan pengganti sendiri (Q05 #5).
              </p>
            </div>

            <div className="mt-auto flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setOpen(false);
                }}
              >
                Batal
              </Button>
              <Button type="submit" disabled={!canSubmit}>
                {save.isPending ? 'Mengirim…' : 'Kirim laporan'}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Modal ringkas "Tambah catatan teknis" untuk tombol cepat di Beranda Operator. */
export function AddTechnicalNoteDialog({
  eventId,
  trigger,
}: {
  eventId: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const bodyId = useId();
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: () => addNote(eventId, { body: body.trim() }),
    onSuccess: async () => {
      toast.success('Catatan teknis disimpan');
      setBody('');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setBody('');
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah catatan teknis</DialogTitle>
          <DialogDescription>
            Catatan lama tidak dapat dihapus; koreksi ditambahkan sebagai entri baru.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (body.trim()) save.mutate();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={bodyId}>Catatan</Label>
            <Textarea
              id={bodyId}
              rows={4}
              maxLength={2000}
              placeholder="Tulis catatan teknis"
              value={body}
              onChange={(event) => {
                setBody(event.target.value);
              }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                setOpen(false);
              }}
            >
              Batal
            </Button>
            <Button type="submit" disabled={!body.trim() || save.isPending}>
              {save.isPending ? 'Menyimpan…' : 'Simpan catatan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
