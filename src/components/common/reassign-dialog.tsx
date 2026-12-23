'use client';

import { type QueryKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserRoundCogIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';

import { activityHistoryKeys } from '@/components/common/activity-history-section';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { reassignBooking } from '@/features/bookings/api';
import { inquiryHandlersQuery, reassignInquiry } from '@/features/inquiries/api';
import { notificationKeys } from '@/features/notifications/api';

export interface ReassignDialogProps {
  kind: 'inquiry' | 'booking';
  recordId: string;
  recordCode: string;
  currentHandlerId?: string | null;
  currentHandlerName?: string | null;
  invalidateKeys: readonly QueryKey[];
  trigger?: ReactNode;
}

export function ReassignDialog({
  kind,
  recordId,
  recordCode,
  currentHandlerId,
  currentHandlerName,
  invalidateKeys,
  trigger,
}: ReassignDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const handlers = useQuery({
    ...inquiryHandlersQuery,
    enabled: open,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const body = {
        handledById: selectedId,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      };
      return kind === 'inquiry' ? reassignInquiry(recordId, body) : reassignBooking(recordId, body);
    },
    meta: { errorToast: false },
    onSuccess: async () => {
      toast.success('Penanggung jawab berhasil dialihkan');
      setOpen(false);
      setSelectedId('');
      setReason('');
      setErrorText(null);
      await Promise.all([
        ...invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
        queryClient.invalidateQueries({ queryKey: activityHistoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
      ]);
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error ? err.message : 'Gagal mengalihkan penanggung jawab. Coba lagi.';
      setErrorText(message);
    },
  });

  const options = handlers.data ?? [];
  const canSubmit = Boolean(selectedId) && selectedId !== currentHandlerId && !submit.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSelectedId('');
          setReason('');
          setErrorText(null);
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs">
            <UserRoundCogIcon className="size-3.5" aria-hidden="true" />
            Alihkan PIC
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Alihkan PIC {kind === 'inquiry' ? 'Inquiry' : 'Booking'} · {recordCode}
          </DialogTitle>
          <DialogDescription>
            {currentHandlerName
              ? `PIC saat ini: ${currentHandlerName}. Pengalihan akan dicatat di riwayat aktivitas dan mengirimkan notifikasi ke PIC terkait.`
              : 'Pilih pengguna aktif yang berwenang menjadi penanggung jawab.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reassign-pic-select">Penanggung jawab baru</Label>
            <Select
              value={selectedId}
              onValueChange={(value) => {
                setSelectedId(value);
                setErrorText(null);
              }}
              disabled={handlers.isPending || submit.isPending}
            >
              <SelectTrigger id="reassign-pic-select">
                <SelectValue
                  placeholder={
                    handlers.isPending ? 'Memuat daftar penanggung jawab…' : 'Pilih pengguna'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {options.map((user) => {
                  const isCurrent = user.id === currentHandlerId;
                  return (
                    <SelectItem key={user.id} value={user.id} disabled={isCurrent}>
                      {user.fullName} · {user.roleName}
                      {isCurrent ? ' (PIC saat ini)' : ''}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reassign-pic-reason">Alasan pengalihan (opsional)</Label>
            <Textarea
              id="reassign-pic-reason"
              rows={3}
              maxLength={500}
              placeholder="Contoh: Pembagian beban tindak lanjut akhir pekan"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
              }}
              disabled={submit.isPending}
            />
          </div>

          {errorText ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errorText}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={submit.isPending}
            onClick={() => {
              setOpen(false);
            }}
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => {
              submit.mutate();
            }}
          >
            {submit.isPending ? 'Menyimpan…' : 'Simpan pengalihan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
