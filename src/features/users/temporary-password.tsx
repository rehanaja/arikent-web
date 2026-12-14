'use client';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface Credential {
  username: string;
  password: string;
}

/** Password sementara hanya ditampilkan sekali; tidak disimpan di cache query. */
export function TemporaryPassword({
  credential,
  onClose,
}: {
  credential: Credential | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={credential !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Password sementara</DialogTitle>
          <DialogDescription>
            Hanya ditampilkan sekali. Berikan kepada {credential?.username}; wajib diganti saat
            masuk.
          </DialogDescription>
        </DialogHeader>
        <code className="rounded-md border bg-card p-2 text-base break-all select-all">
          {credential?.password}
        </code>
        <Button
          onClick={() => {
            navigator.clipboard
              .writeText(credential?.password ?? '')
              .then(() => toast.success('Password disalin'))
              .catch(() => toast.error('Tidak bisa menyalin otomatis. Pilih teksnya lalu salin.'));
          }}
        >
          Salin
        </Button>
      </DialogContent>
    </Dialog>
  );
}
